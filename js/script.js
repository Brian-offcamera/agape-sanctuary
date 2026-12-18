// Agape Sanctuary website: one script shared by every page.
// Each feature first checks that its part of the page exists.

const root = document.documentElement;
root.classList.add("has-js");

/* ---------- 1. Menu toggle (small screens) ---------- */
const menuButton = document.querySelector(".menu-button");
const siteNav = document.querySelector(".site-nav");

function setMenu(isOpen) {
  siteNav.classList.toggle("is-open", isOpen);
  menuButton.setAttribute("aria-expanded", isOpen);
  menuButton.textContent = isOpen ? "Close menu" : "Menu";
}

menuButton.hidden = false;
menuButton.addEventListener("click", function () {
  setMenu(!siteNav.classList.contains("is-open"));
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ---------- 2. Dark mode, remembered for the next visit ---------- */
const themeButton = document.querySelector(".theme-button");

function readSavedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch (error) {
    return null; // Some browsers block storage in private mode
  }
}

function setTheme(theme) {
  root.dataset.theme = theme;
  themeButton.textContent = theme === "dark" ? "Light mode" : "Dark mode";
}

const deviceIsDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
setTheme(readSavedTheme() || (deviceIsDark ? "dark" : "light"));
themeButton.hidden = false;

themeButton.addEventListener("click", function () {
  const newTheme = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(newTheme);
  try {
    localStorage.setItem("theme", newTheme);
  } catch (error) {
    // The theme still changes, it just is not remembered
  }
});

/* ---------- 3. Home page: which service is next? ---------- */
// Ghana is on GMT all year, so the UTC time is the time in Accra.
function findNextService(now) {
  const day = now.getUTCDay(); // 0 is Sunday
  const minutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const firstStart = 7 * 60;
  const secondStart = 8 * 60;
  const secondEnd = 11 * 60;

  if (day === 0 && minutes < firstStart) {
    return { text: "Next: first service, today at 7:00 am." };
  }
  if (day === 0 && minutes < secondStart) {
    return { text: "First service is on now, until 8:00 am.", on: "first" };
  }
  if (day === 0 && minutes < secondEnd) {
    return { text: "Second service is on now, until 11:00 am.", on: "second" };
  }

  const daysLeft = 7 - day;
  const when = daysLeft === 1 ? "tomorrow" : "in " + daysLeft + " days";
  return { text: "Next: first service, Sunday at 7:00 am (" + when + ")." };
}

const nextMeeting = document.querySelector("#next-meeting");

if (nextMeeting) {
  const next = findNextService(new Date());
  nextMeeting.textContent = next.text;
  nextMeeting.hidden = false;

  if (next.on) {
    document.querySelector(".service-" + next.on).classList.add("is-on");
  }
}

/* ---------- 4. Books page: filter by title ---------- */
const bookSearch = document.querySelector("#book-search");

if (bookSearch) {
  const books = document.querySelectorAll(".book");
  const bookCount = document.querySelector("#book-count");
  document.querySelector(".search").hidden = false;

  // Treat curly and straight apostrophes as the same letter
  const simplify = function (text) {
    return text.toLowerCase().replace(/[’']/g, "").trim();
  };

  const filterBooks = function () {
    const wanted = simplify(bookSearch.value);
    let shown = 0;

    books.forEach(function (book) {
      const title = simplify(book.querySelector("h2").textContent);
      const matches = title.includes(wanted);
      book.hidden = !matches;
      if (matches) shown++;
    });

    bookCount.textContent = shown === 0
      ? "No title matches. Try one word, such as “mind”."
      : "Showing " + shown + " of " + books.length + " books";
  };

  bookSearch.addEventListener("input", filterBooks);
  filterBooks();
}

/* ---------- 5. Contact page: form validation ---------- */
const contactForm = document.querySelector("#contact-form");

if (contactForm) {
  const CHURCH_PHONE = "+233244290212";
  const fields = contactForm.elements;
  const readyBox = document.querySelector("#message-ready");
  const readyText = document.querySelector("#ready-text");
  const copyButton = document.querySelector("#copy-button");

  // Each rule returns an error message, or "" when the answer is fine
  const rules = {
    name: function (value) {
      return value.length < 2 ? "Enter your name." : "";
    },
    phone: function (value) {
      const digits = value.replace(/[\s-]/g, "");
      return /^(0|\+233)\d{9}$/.test(digits)
        ? ""
        : "Enter a Ghana number, such as 024 000 0000 or +233 24 000 0000.";
    },
    topic: function (value) {
      return value === "" ? "Choose what your message is about." : "";
    },
    message: function (value) {
      return value.length < 10 ? "Write at least 10 characters." : "";
    },
  };

  const checkField = function (name) {
    const field = fields[name];
    const errorText = rules[name](field.value.trim());
    const errorBox = document.querySelector("#" + name + "-error");

    errorBox.textContent = errorText;
    errorBox.hidden = errorText === "";
    field.setAttribute("aria-invalid", errorText !== "");
    return errorText === "";
  };

  // Check a field when the visitor leaves it, then again as they fix it
  Object.keys(rules).forEach(function (name) {
    fields[name].addEventListener("blur", function () {
      if (fields[name].value !== "") checkField(name);
    });
    fields[name].addEventListener("input", function () {
      readyBox.hidden = true; // The old message is now out of date
      if (fields[name].getAttribute("aria-invalid") === "true") checkField(name);
    });
  });

  contactForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const badFields = Object.keys(rules).filter(function (name) {
      return !checkField(name);
    });

    if (badFields.length > 0) {
      readyBox.hidden = true;
      fields[badFields[0]].focus();
      return;
    }

    const message =
      "Hello, my name is " + fields.name.value.trim() + ".\n" +
      "About: " + fields.topic.value + "\n" +
      fields.message.value.trim() + "\n" +
      "My number: " + fields.phone.value.trim();

    readyText.textContent = message;
    document.querySelector("#sms-link").href =
      "sms:" + CHURCH_PHONE + "?body=" + encodeURIComponent(message);
    copyButton.textContent = "Copy message";
    readyBox.hidden = false;
    readyBox.focus();
  });

  copyButton.addEventListener("click", async function () {
    try {
      await navigator.clipboard.writeText(readyText.textContent);
      copyButton.textContent = "Message copied";
    } catch (error) {
      copyButton.textContent = "Could not copy. Select the text instead";
    }
  });

  // "Ask about this book" links arrive as contact.html?book=Title
  const book = new URLSearchParams(window.location.search).get("book");
  if (book) {
    fields.topic.value = "Books";
    fields.message.value = "Is “" + book + "” in stock, and how much is it?";
  }
}
