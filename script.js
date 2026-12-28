
/* ==========================================
   AY PRIME GPT
   SUPABASE + GEMINI AI CONNECTION
========================================== */


/* SUPABASE CONNECTION */

const SUPABASE_URL = "https://vnayksmjrcodyzcyjaxw.supabase.co";

const SUPABASE_KEY = "sb_publishable_Yt3UmBJUWxzVZK4czj8DxQ_cRqgshb7";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);


/* ELEMENTS */

const authScreen = document.getElementById("authScreen");
const mainApp = document.getElementById("mainApp");

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const forgotForm = document.getElementById("forgotForm");

const showSignup = document.getElementById("showSignup");
const showLogin = document.getElementById("showLogin");
const forgotLink = document.getElementById("forgotLink");
const backToLogin = document.getElementById("backToLogin");

const loginFormElement = document.getElementById("loginFormElement");
const signupFormElement = document.getElementById("signupFormElement");
const forgotFormElement = document.getElementById("forgotFormElement");

const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");

const chatArea = document.getElementById("chatArea");
const welcome = document.getElementById("welcome");
const messages = document.getElementById("messages");

const userInput = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");


/* NOTIFICATIONS */

function notify(message) {
  alert(message);
}


/* AUTH SCREEN SWITCHING */

function showAuthScreen(screen) {
  loginForm.classList.add("hidden");
  signupForm.classList.add("hidden");
  forgotForm.classList.add("hidden");

  screen.classList.remove("hidden");
}

showSignup.addEventListener("click", () => {
  showAuthScreen(signupForm);
});

showLogin.addEventListener("click", () => {
  showAuthScreen(loginForm);
});

forgotLink.addEventListener("click", () => {
  showAuthScreen(forgotForm);
});

backToLogin.addEventListener("click", () => {
  showAuthScreen(loginForm);
});


/* SHOW MAIN APP */

function openApp(user) {
  authScreen.classList.add("hidden");
  mainApp.classList.remove("hidden");

  profileName.textContent =
    user.user_metadata?.full_name || "AY PRIME USER";

  profileEmail.textContent = user.email || "";
}


/* SIGN UP */

signupFormElement.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = document.getElementById("signupName").value.trim();
  const username = document.getElementById("signupUsername").value.trim();
  const email = document.getElementById("signupEmail").value.trim();

  const password = document.getElementById("signupPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (!name || !username || !email || !password) {
    notify("Please complete all fields.");
    return;
  }

  if (password.length < 8) {
    notify("Password must contain at least 8 characters.");
    return;
  }

  if (password !== confirmPassword) {
    notify("Passwords do not match.");
    return;
  }

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,

    options: {
      data: {
        full_name: name,
        username: username
      }
    }
  });

  if (error) {
    notify(error.message);
    return;
  }

  if (data.session) {
    openApp(data.user);
  } else {
    notify(
      "Account created! Check your email to confirm your account, then sign in."
    );

    showAuthScreen(loginForm);
  }

});


/* LOGIN */

loginFormElement.addEventListener("submit", async (event) => {
  event.preventDefault();

  const identity =
    document.getElementById("loginIdentity").value.trim();

  const password =
    document.getElementById("loginPassword").value;

  if (!identity.includes("@")) {
    notify("For now, please sign in using your email address.");
    return;
  }

  const { data, error } =
    await supabaseClient.auth.signInWithPassword({
      email: identity,
      password
    });

  if (error) {
    notify(error.message);
    return;
  }

  openApp(data.user);

});


/* FORGOT PASSWORD */

forgotFormElement.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email =
    document.getElementById("resetEmail").value.trim();

  const { error } =
    await supabaseClient.auth.resetPasswordForEmail(email);

  if (error) {
    notify(error.message);
    return;
  }

  notify("Password reset link sent. Check your email.");

});


/* RESTORE SESSION */

async function checkSession() {

  const { data, error } =
    await supabaseClient.auth.getSession();

  if (error) {
    notify("Could not restore your session.");
    return;
  }

  if (data.session) {
    openApp(data.session.user);
  }

}

checkSession();


/* AUTH STATE */

supabaseClient.auth.onAuthStateChange((event, session) => {

  if (event === "SIGNED_OUT") {

    mainApp.classList.add("hidden");
    authScreen.classList.remove("hidden");

    showAuthScreen(loginForm);

    chatHistory = [];

  }

});


/* LOGOUT */

document.getElementById("logoutButton")
  .addEventListener("click", async () => {

    const { error } =
      await supabaseClient.auth.signOut();

    if (error) {
      notify(error.message);
    }

  });


/* CHAT MODE */

let currentMode = "chat";

let chatHistory = [];

document.querySelectorAll(".mode").forEach(button => {

  button.addEventListener("click", () => {

    document.querySelectorAll(".mode").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    currentMode = button.dataset.mode;

    userInput.placeholder =
      currentMode === "code"
        ? "Describe the code you want to create..."
        : "Message AY PRIME GPT...";

  });

});


/* ADD MESSAGE */

function addMessage(content, sender) {

  const message = document.createElement("div");

  message.className = "message " + sender;

  message.textContent = content;

  messages.appendChild(message);

  chatArea.scrollTop = chatArea.scrollHeight;

  return message;

}


/* SEND MESSAGE TO REAL AI */

async function sendMessage() {

  const text = userInput.value.trim();

  if (!text) {
    return;
  }

  if (sendButton.disabled) {
    return;
  }

  try {

    const { data, error } =
      await supabaseClient.auth.getSession();

    if (error || !data.session) {
      notify("Please sign in again.");
      return;
    }

    const session = data.session;

    welcome.classList.add("hidden");

    addMessage(text, "user");

    userInput.value = "";

    userInput.style.height = "auto";

    const requestMessages = [
      ...chatHistory,
      {
        role: "user",
        text: text
      }
    ].slice(-20);

    const loadingMessage = addMessage(
      "AY PRIME GPT is thinking...",
      "ai"
    );

    sendButton.disabled = true;

    const response = await fetch(
      "/.netlify/functions/chat",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",

          "Authorization":
            `Bearer ${session.access_token}`
        },

        body: JSON.stringify({
          messages: requestMessages,
          mode: currentMode
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "AI request failed."
      );
    }

    if (!result.answer) {
      throw new Error("The AI returned an empty response.");
    }

    loadingMessage.textContent = result.answer;

    chatHistory = [
      ...requestMessages,
      {
        role: "model",
        text: result.answer
      }
    ].slice(-20);

  } catch (error) {

    console.error("AI connection error:", error);

    addMessage(
      "Sorry, something went wrong: " + error.message,
      "ai"
    );

  } finally {

    sendButton.disabled = false;

    chatArea.scrollTop = chatArea.scrollHeight;

  }

}


/* SEND BUTTON */

sendButton.addEventListener("click", sendMessage);


/* ENTER TO SEND */

userInput.addEventListener("keydown", event => {

  if (event.key === "Enter" && !event.shiftKey) {

    event.preventDefault();

    sendMessage();

  }

});


/* AUTO RESIZE INPUT */

userInput.addEventListener("input", () => {

  userInput.style.height = "auto";

  userInput.style.height =
    Math.min(userInput.scrollHeight, 120) + "px";

});


/* SUGGESTIONS */

document.querySelectorAll(".suggestion").forEach(button => {

  button.addEventListener("click", () => {

    userInput.value = button.dataset.prompt;

    userInput.focus();

    userInput.dispatchEvent(new Event("input"));

  });

});


/* NEW CHAT */

document.getElementById("newChat")
  .addEventListener("click", () => {

    messages.innerHTML = "";

    chatHistory = [];

    welcome.classList.remove("hidden");

    userInput.value = "";

    userInput.focus();

  });


/* USER MENU */

document.getElementById("menuButton")
  .addEventListener("click", () => {

    document.getElementById("userMenu")
      .classList.toggle("hidden");

  });


/* ATTACHMENTS */

const attachButton =
  document.getElementById("attachButton");

const fileInput =
  document.getElementById("fileInput");

const attachmentPreview =
  document.getElementById("attachmentPreview");

let selectedFiles = [];


attachButton.addEventListener("click", () => {
  fileInput.click();
});


fileInput.addEventListener("change", () => {

  selectedFiles.push(
    ...Array.from(fileInput.files)
  );

  renderAttachments();

  fileInput.value = "";

});


function renderAttachments() {

  attachmentPreview.innerHTML = "";

  selectedFiles.forEach((file, index) => {

    const item = document.createElement("div");

    item.className = "attachment-item";

    const name = document.createElement("span");

    name.textContent = file.name;

    const remove = document.createElement("button");

    remove.type = "button";

    remove.textContent = "×";

    remove.addEventListener("click", () => {

      selectedFiles.splice(index, 1);

      renderAttachments();

    });

    item.append(name, remove);

    attachmentPreview.appendChild(item);

  });

}


/* APPLICATION READY */

console.log("AY PRIME GPT initialized.");
console.log("Supabase authentication connected.");
console.log("Gemini AI backend connection enabled.");
