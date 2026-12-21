export {};

const appointmentForm = document.querySelector<HTMLFormElement>("[data-appointment-form]");
if (appointmentForm) {
  const status = appointmentForm.querySelector<HTMLElement>("[data-form-status]");
  const submit = appointmentForm.querySelector<HTMLButtonElement>("button[type='submit']");
  const preview = appointmentForm.dataset.preview === "true";
  const email = appointmentForm.querySelector<HTMLInputElement>("[name=email]")!;
  const emailField = appointmentForm.querySelector<HTMLElement>("[data-email-field]")!;
  const method = appointmentForm.elements.namedItem("contactPreference");
  if (!(method instanceof HTMLSelectElement)) throw new Error("Missing contact preference");
  const setRequired = () => {
    email.required = method.value === "email";
    email.disabled = !email.required;
    emailField.hidden = !email.required;
    appointmentForm.querySelector<HTMLElement>("[data-email-required]")!.hidden = !email.required;
  };
  method.addEventListener("change", setRequired);
  window.addEventListener("pageshow", setRequired);
  setRequired();

  appointmentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!appointmentForm.reportValidity()) return;
    status?.classList.remove("is-error", "is-success");

    if (preview) {
      if (status) {
        status.textContent = "Preview only — no message was sent. Please call 250-962-5351 to contact the clinic.";
        status.classList.add("is-success");
      }
      return;
    }

    if (status) status.textContent = "Sending…";
    if (submit) submit.disabled = true;

    try {
      const response = await fetch(appointmentForm.action, {
        method: "POST",
        body: new FormData(appointmentForm),
        headers: { Accept: "application/json" }
      });
      const data = await response.json() as { ok?: boolean; message?: string };
      if (!response.ok || !data.ok) throw new Error(data.message || "The request could not be sent.");
      if (status) {
        status.textContent = data.message || "Thank you. The team will be in touch.";
        status.classList.add("is-success");
      }
      appointmentForm.reset();
      setRequired();
      const turnstile = (window as Window & { turnstile?: { reset: () => void } }).turnstile;
      turnstile?.reset();
    } catch (error) {
      if (status) {
        status.textContent = error instanceof Error ? error.message : "Something went wrong. Please call 250-962-5351.";
        status.classList.add("is-error");
      }
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  if (preview && submit) {
    appointmentForm.querySelector("fieldset")!.disabled = false;
    submit.disabled = false;
  }
}
