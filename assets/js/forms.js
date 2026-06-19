/**
 * Form behavior for the static Shamsa site.
 *
 * Handles shared status messages, the seven-step consultation intake, conditional
 * fields, browser-native validation, and Formspree submission. The HTML remains
 * ordinary forms so backend/provider changes can stay localized.
 */

/* Return the live status node, creating one for simpler static forms if needed. */
function getStatus(form) {
  let message = form.querySelector(".form-status");
  if (!message) {
    message = document.createElement("p");
    message.className = "form-status";
    message.setAttribute("role", "status");
    message.setAttribute("aria-live", "polite");
    form.append(message);
  }
  message.hidden = false;
  return message;
}

/* Write a visible form message using the existing status styling. */
function setStatus(form, text, type = "error") {
  const message = getStatus(form);
  message.textContent = text;
  message.dataset.type = type;
}

/* Show only the dedicated success panel after a confirmed submission. */
function showFormSuccess(form) {
  const status = form.querySelector(".form-status");
  if (status) {
    status.textContent = "";
    status.hidden = true;
  }
  const success = form.querySelector("[data-success]");
  if (success) {
    form.querySelectorAll("[data-step], [data-form-body], [data-submit-inline], .form-actions, .form-progress").forEach((item) => {
      item.hidden = true;
    });
    success.hidden = false;
    success.classList.add("is-active");
    success.focus?.();
  }
}

/* Validate only the current step/container so users are not blocked by later fields. */
function validateContainer(container) {
  const fields = Array.from(container.querySelectorAll("input, select, textarea"));
  const invalid = fields.find((field) => !field.checkValidity());
  if (invalid) {
    invalid.reportValidity();
    invalid.focus();
    return false;
  }
  return true;
}

/* Multi-step controller for the consultation intake form. */
function initMultiStepForm(form) {
  if (form.dataset.multiStepReady === "true") return;
  form.dataset.multiStepReady = "true";

  const steps = Array.from(form.querySelectorAll("[data-step]"));
  const prev = form.querySelector("[data-prev]");
  const next = form.querySelector("[data-next]");
  const submit = form.querySelector("[data-submit]");
  const progressText = form.querySelector("[data-progress-text]");
  const progressBar = form.querySelector("[data-progress-bar]");
  let current = 0;

  /* Keep visual step, button visibility, and progress indicators in sync. */
  const showStep = (index) => {
    current = Math.max(0, Math.min(index, steps.length - 1));
    steps.forEach((step, stepIndex) => {
      step.classList.toggle("is-active", stepIndex === current);
    });
    if (prev) prev.hidden = current === 0;
    if (next) next.hidden = current === steps.length - 1;
    if (submit) submit.hidden = current !== steps.length - 1;
    if (progressText) progressText.textContent = `مرحله ${current + 1} از ${steps.length}`;
    if (progressBar) progressBar.style.inlineSize = `${((current + 1) / steps.length) * 100}%`;
    const status = form.querySelector(".form-status");
    if (status) {
      status.textContent = "";
      status.hidden = true;
    }
  };

  /* Next validates the active step before advancing. */
  next?.addEventListener("click", () => {
    if (!validateContainer(steps[current])) {
      setStatus(form, "لطفا فیلدهای الزامی این مرحله را کامل کنید.");
      return;
    }
    showStep(current + 1);
  });

  /* Previous never validates; users can always move back to edit information. */
  prev?.addEventListener("click", () => showStep(current - 1));
  showStep(0);
}

/* Reveal follow-up fields only when the triggering answer requires them. */
function updateConditionalField(trigger) {
  const form = trigger.closest("form");
  const targetId = trigger.dataset.conditionalTarget;
  const target = targetId ? form?.querySelector(`[id="${targetId}"]`) : null;
  if (!target) return;

  const shouldShow = trigger.value === "yes";
  target.hidden = !shouldShow;
  target.querySelectorAll("input, select, textarea").forEach((field) => {
    if (shouldShow) {
      if (field.dataset.wasRequired === "true") field.required = true;
      field.disabled = false;
    } else {
      /* Hidden conditional fields are disabled so they do not validate or submit. */
      if (field.required) field.dataset.wasRequired = "true";
      field.required = false;
      field.disabled = true;
      field.value = "";
    }
  });
}

/* Bind all conditional triggers once, including forms loaded after page parse. */
function initConditionalFields(scope = document) {
  scope.querySelectorAll("[data-conditional-trigger]").forEach((trigger) => {
    if (trigger.dataset.conditionalReady === "true") return;
    trigger.dataset.conditionalReady = "true";
    trigger.addEventListener("change", () => updateConditionalField(trigger));
    updateConditionalField(trigger);
  });
}

/* Initialize page-native forms once the DOM is available. */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-multi-step]").forEach(initMultiStepForm);
  initConditionalFields();
});

/* Intercept Formspree-backed forms and submit them with fetch for inline UX. */
document.addEventListener("submit", async (event) => {
  const form = event.target.closest("[data-form-provider='formspree']");
  if (!form) return;

  event.preventDefault();

  /* On multi-step forms, submit validates the final active step only. */
  const activeStep = form.querySelector("[data-step].is-active");
  if (activeStep && !validateContainer(activeStep)) {
    setStatus(form, "لطفا فیلدهای الزامی را تکمیل کنید.");
    return;
  }

  /* Keep placeholders from silently submitting during staging or handoff. */
  if (!form.action || !form.action.startsWith("https://formspree.io/f/")) {
    form.setAttribute("data-form-status", "invalid-endpoint");
    setStatus(form, "فرم آماده است، اما نشانی ارسال نهایی هنوز تنظیم نشده است.", "error");
    return;
  }

  /* Disable submit controls while the network request is pending. */
  const submitButtons = Array.from(form.querySelectorAll("button[type='submit'], [data-submit]"));
  submitButtons.forEach((button) => {
    button.disabled = true;
    button.dataset.originalText = button.textContent;
    button.textContent = "در حال ارسال...";
  });
  setStatus(form, "در حال ارسال اطلاعات...", "success");

  try {
    /* Formspree accepts multipart FormData and returns JSON when requested. */
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: {
        Accept: "application/json"
      }
    });

    if (!response.ok) {
      throw new Error("Form submission failed");
    }

    form.reset();
    form.setAttribute("data-form-status", "submitted");
    showFormSuccess(form);
  } catch (error) {
    setStatus(form, "ارسال فرم با خطا روبه‌رو شد. لطفا چند دقیقه دیگر دوباره تلاش کنید یا با دفتر تماس بگیرید.");
  } finally {
    /* Restore button labels even after an error so the form remains usable. */
    submitButtons.forEach((button) => {
      button.disabled = false;
      if (button.dataset.originalText) button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    });
  }
});
