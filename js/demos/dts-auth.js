// Client-only walkthrough of the DTS login and OTP endpoint flow.
import { h } from "../dom.js";

const DEMO_ACCOUNT = { email: "demo@dts.local", password: "DemoPass123!" };
const DEMO_OTP = "123456";
const OTP_LIFETIME_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 4;

const json = value => JSON.stringify(value, null, 2);
const makeToken = () => [...crypto.getRandomValues(new Uint8Array(16))]
  .map(byte => byte.toString(16).padStart(2, "0")).join("");

export function mount(root) {
  root.classList.add("dts-auth-demo");
  const csrfToken = makeToken();
  let otpCsrfToken = "";
  let otpIssuedAt = 0;
  let attempts = 0;
  let otpTimer = 0;

  const loginEmail = h("input", { id: "dts-auth-email", type: "email", value: DEMO_ACCOUNT.email, autocomplete: "off" });
  const loginPassword = h("input", { id: "dts-auth-password", type: "password", value: DEMO_ACCOUNT.password, autocomplete: "off" });
  const otpInput = h("input", { id: "dts-auth-otp", inputmode: "numeric", maxlength: "6", value: DEMO_OTP, disabled: true });
  const loginResult = h("div", { class: "result", "aria-live": "polite" }, "Submit the sample login to request a demo OTP.");
  const otpResult = h("div", { class: "result", "aria-live": "polite" }, "OTP verification is available after login.");
  const loginRequest = h("pre", { class: "code" }, "POST /DTS/server-logic/config/auth.php");
  const loginResponse = h("pre", { class: "code" }, "No response yet.");
  const otpRequest = h("pre", { class: "code" }, "POST /DTS/server-logic/config/verify-otp.php");
  const otpResponse = h("pre", { class: "code" }, "No response yet.");
  const otpExpiry = h("span", { class: "muted" }, "Not issued");
  const verifyBtn = h("button", { class: "btn", type: "button", disabled: true }, "Verify OTP");
  const resetBtn = h("button", { class: "btn", type: "button" }, "Reset demo");

  const field = (label, control) => h("div", { class: "field" }, h("label", { for: control.id }, label), control);
  const showResult = (element, ok, message) => {
    element.className = "result " + (ok ? "ok" : "bad");
    element.textContent = message;
  };
  const writeOtpExpiry = () => {
    const remaining = Math.max(0, Math.ceil((otpIssuedAt + OTP_LIFETIME_MS - Date.now()) / 1000));
    otpExpiry.textContent = remaining ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")} remaining` : "Expired";
    if (!remaining) verifyBtn.disabled = true;
  };

  const loginBtn = h("button", { class: "btn primary", type: "button", onclick: () => {
    const payload = {
      csrf_token: csrfToken,
      email: loginEmail.value.trim(),
      password: "[demo password hidden]",
      login: true,
    };
    loginRequest.textContent = `POST /DTS/server-logic/config/auth.php\nContent-Type: application/x-www-form-urlencoded\n\n${json(payload)}`;

    if (!loginEmail.value.trim() || !loginPassword.value) {
      loginResponse.textContent = json({ status: "error", message: "Missing required login fields", code: 400 });
      showResult(loginResult, false, "Enter the demo email and password.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.value.trim())) {
      loginResponse.textContent = json({ status: "error", message: "Invalid email format", code: 400 });
      showResult(loginResult, false, "The email format was rejected.");
      return;
    }
    if (loginEmail.value.trim() !== DEMO_ACCOUNT.email || loginPassword.value !== DEMO_ACCOUNT.password) {
      loginResponse.textContent = json({ status: "error", message: "Invalid credentials", code: 401 });
      showResult(loginResult, false, "The demo account did not match.");
      return;
    }

    otpCsrfToken = makeToken();
    otpIssuedAt = Date.now();
    attempts = 0;
    otpInput.disabled = false;
    verifyBtn.disabled = false;
    otpResponse.textContent = "No response yet.";
    loginResponse.textContent = json({
      status: "success",
      redirect: "/DTS/pages/otp.php?user_id=[demo-user]&auth_token=[demo-token]",
    });
    showResult(loginResult, true, "Login accepted. DTS redirects to the OTP page; a code is sent by email.");
    showResult(otpResult, true, `Demo OTP: ${DEMO_OTP} (shown here instead of sending email).`);
    clearInterval(otpTimer);
    writeOtpExpiry();
    otpTimer = setInterval(writeOtpExpiry, 1000);
  } }, "POST login");

  verifyBtn.addEventListener("click", () => {
    const digits = otpInput.value;
    const payload = {
      csrf_token: otpCsrfToken,
      ...Object.fromEntries(Array.from({ length: 6 }, (_, index) => [`digit${index + 1}`, digits[index] || ""])),
    };
    otpRequest.textContent = `POST /DTS/server-logic/config/verify-otp.php\nContent-Type: application/x-www-form-urlencoded\n\n${json(payload)}`;

    if (Date.now() - otpIssuedAt > OTP_LIFETIME_MS) {
      otpResponse.textContent = json({ status: "error", message: "OTP expired. Please request a new code", require_new_otp: true });
      showResult(otpResult, false, "OTP expired. Reset the demo to start over.");
      verifyBtn.disabled = true;
      writeOtpExpiry();
      return;
    }
    if (!/^\d{6}$/.test(digits)) {
      otpResponse.textContent = json({ status: "error", message: "Invalid OTP format", attempts_remaining: MAX_OTP_ATTEMPTS - attempts });
      showResult(otpResult, false, "Enter exactly six digits.");
      return;
    }
    if (digits !== DEMO_OTP) {
      attempts++;
      const attemptsRemaining = Math.max(0, MAX_OTP_ATTEMPTS - attempts);
      otpResponse.textContent = json({
        status: "error",
        message: attemptsRemaining ? `Invalid OTP. ${attemptsRemaining} attempt(s) remaining` : "Account locked after too many attempts",
        attempts_remaining: attemptsRemaining,
      });
      showResult(otpResult, false, attemptsRemaining
        ? `Incorrect code. ${attemptsRemaining} attempts remaining.`
        : "Incorrect code. This demo flow is locked; reset to start again.");
      if (!attemptsRemaining) verifyBtn.disabled = true;
      return;
    }

    otpResponse.textContent = json({ status: "success", redirect: "/DTS/pages/dashboard.php" });
    showResult(otpResult, true, "OTP verified. DTS regenerates the session ID and redirects to the dashboard.");
    verifyBtn.disabled = true;
    clearInterval(otpTimer);
  });

  resetBtn.addEventListener("click", () => {
    clearInterval(otpTimer);
    otpCsrfToken = "";
    otpIssuedAt = 0;
    attempts = 0;
    otpInput.value = DEMO_OTP;
    otpInput.disabled = true;
    verifyBtn.disabled = true;
    loginRequest.textContent = "POST /DTS/server-logic/config/auth.php";
    loginResponse.textContent = "No response yet.";
    otpRequest.textContent = "POST /DTS/server-logic/config/verify-otp.php";
    otpResponse.textContent = "No response yet.";
    otpExpiry.textContent = "Not issued";
    showResult(loginResult, false, "Submit the sample login to request a demo OTP.");
    loginResult.className = "result";
    otpResult.className = "result";
    otpResult.textContent = "OTP verification is available after login.";
  });

  root.append(
    h("div", { class: "panel" },
      h("p", null, "This is a browser-only simulation of the DTS flow. It does not call the live DTS server or use real credentials."),
      h("p", { class: "note" }, `Sample login: ${DEMO_ACCOUNT.email} / ${DEMO_ACCOUNT.password}. Demo OTP: ${DEMO_OTP}.`)),
    h("div", { class: "demo-grid" },
      h("div", null,
        h("h3", null, "1. Login API"),
        h("p", { class: "muted" }, "The DTS login endpoint validates the session CSRF token, checks the password, then starts the email OTP step."),
        field("demo email", loginEmail), field("demo password", loginPassword), loginBtn, loginResult,
        h("div", { class: "field", style: "margin-top:12px" }, h("label", null, "request"), loginRequest),
        h("div", { class: "field" }, h("label", null, "response"), loginResponse)),
      h("div", null,
        h("h3", null, "2. Verify OTP API"),
        h("p", { class: "muted" }, "The OTP page creates a new CSRF token. Verification posts it with digit1 through digit6."),
        field("six-digit demo code", otpInput),
        h("div", { class: "row" }, verifyBtn, resetBtn, otpExpiry),
        otpResult,
        h("div", { class: "field", style: "margin-top:12px" }, h("label", null, "request"), otpRequest),
        h("div", { class: "field" }, h("label", null, "response"), otpResponse))),
    h("p", { class: "note" }, "The browser only simulates the endpoint responses. In DTS, password checks, OTP storage, attempt limits, CSRF validation, and session changes happen on the PHP server."));
}
