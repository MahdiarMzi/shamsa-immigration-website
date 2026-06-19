function getEnglishStatus(form) {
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

function setEnglishStatus(form, text, type = "error") {
  const message = getEnglishStatus(form);
  message.textContent = text;
  message.dataset.type = type;
}

function showEnglishSuccess(form) {
  const status = form.querySelector(".form-status");
  if (status) {
    status.textContent = "";
    status.hidden = true;
  }
  const success = form.querySelector("[data-success]");
  if (!success) return;
  form.querySelectorAll("[data-step], [data-form-body], [data-submit-inline], .form-actions, .form-progress").forEach((item) => {
    item.hidden = true;
  });
  success.hidden = false;
  success.classList.add("is-active");
  success.focus?.();
}

function validateEnglishContainer(container) {
  const invalid = Array.from(container.querySelectorAll("input, select, textarea")).find((field) => !field.checkValidity());
  if (!invalid) return true;
  invalid.reportValidity();
  invalid.focus();
  return false;
}

function initEnglishMultiStepForm(form) {
  if (form.dataset.multiStepReady === "true") return;
  form.dataset.multiStepReady = "true";
  const steps = Array.from(form.querySelectorAll("[data-step]"));
  const prev = form.querySelector("[data-prev]");
  const next = form.querySelector("[data-next]");
  const submit = form.querySelector("[data-submit]");
  const progressText = form.querySelector("[data-progress-text]");
  const progressBar = form.querySelector("[data-progress-bar]");
  let current = 0;

  const showStep = (index) => {
    current = Math.max(0, Math.min(index, steps.length - 1));
    steps.forEach((step, stepIndex) => step.classList.toggle("is-active", stepIndex === current));
    if (prev) prev.hidden = current === 0;
    if (next) next.hidden = current === steps.length - 1;
    if (submit) submit.hidden = current !== steps.length - 1;
    if (progressText) progressText.textContent = `Step ${current + 1} of ${steps.length}`;
    if (progressBar) progressBar.style.inlineSize = `${((current + 1) / steps.length) * 100}%`;
    const status = form.querySelector(".form-status");
    if (status) {
      status.textContent = "";
      status.hidden = true;
    }
  };

  next?.addEventListener("click", () => {
    if (!validateEnglishContainer(steps[current])) {
      setEnglishStatus(form, "Please complete the required fields in this step.");
      return;
    }
    showStep(current + 1);
  });
  prev?.addEventListener("click", () => showStep(current - 1));
  showStep(0);
}

function updateEnglishConditionalField(trigger) {
  const form = trigger.closest("form");
  const target = trigger.dataset.conditionalTarget ? form?.querySelector(`[id="${trigger.dataset.conditionalTarget}"]`) : null;
  if (!target) return;
  const shouldShow = trigger.value === "yes";
  target.hidden = !shouldShow;
  target.querySelectorAll("input, select, textarea").forEach((field) => {
    if (shouldShow) {
      if (field.dataset.wasRequired === "true") field.required = true;
      field.disabled = false;
    } else {
      if (field.required) field.dataset.wasRequired = "true";
      field.required = false;
      field.disabled = true;
      field.value = "";
    }
  });
}

function initEnglishConditionalFields(scope = document) {
  scope.querySelectorAll("[data-conditional-trigger]").forEach((trigger) => {
    if (trigger.dataset.conditionalReady === "true") return;
    trigger.dataset.conditionalReady = "true";
    trigger.addEventListener("change", () => updateEnglishConditionalField(trigger));
    updateEnglishConditionalField(trigger);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-multi-step]").forEach(initEnglishMultiStepForm);
  initEnglishConditionalFields();
});

document.addEventListener("submit", async (event) => {
  const form = event.target.closest("[data-form-provider='formspree']");
  if (!form) return;
  event.preventDefault();
  const activeStep = form.querySelector("[data-step].is-active");
  if (activeStep && !validateEnglishContainer(activeStep)) {
    setEnglishStatus(form, "Please complete all required fields.");
    return;
  }
  if (!form.action || !form.action.startsWith("https://formspree.io/f/")) {
    setEnglishStatus(form, "This form is ready, but its submission endpoint has not been configured.");
    return;
  }

  const submitButtons = Array.from(form.querySelectorAll("button[type='submit'], [data-submit]"));
  submitButtons.forEach((button) => {
    button.disabled = true;
    button.dataset.originalText = button.textContent;
    button.textContent = "Sending...";
  });
  setEnglishStatus(form, "Sending your information...", "success");

  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Form submission failed");
    form.reset();
    form.setAttribute("data-form-status", "submitted");
    showEnglishSuccess(form);
  } catch (error) {
    setEnglishStatus(form, "The form could not be submitted. Please try again in a few minutes or contact the office.");
  } finally {
    submitButtons.forEach((button) => {
      button.disabled = false;
      if (button.dataset.originalText) button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    });
  }
});
