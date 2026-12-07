// Is the typed timer value a valid number between 1 and 60 minutes? Returns true or false.
function isValidTimer(minutesValue) {
  const cleanText = String(minutesValue).trim();
  const numericMinutes = Number(cleanText);
  return (
    cleanText !== "" &&
    !Number.isNaN(numericMinutes) &&
    numericMinutes >= 1 &&
    numericMinutes <= 60
  );
}

// practiceMode: "no-slides" hides the slide deck card; "slides" keeps the 2-column slide view
let practiceMode = localStorage.getItem("practiceMode") || "no-slides";

// currentSlide: tracks which slide the presenter is currently viewing (used when practiceMode === "slides")
let currentSlide = 1;
const totalSlides = 15;

// targetMinutes: stores the practice time in minutes typed on index.html
let targetMinutes = localStorage.getItem("targetMinutes") || "";

// totalSeconds: total countdown length in seconds (defaults to 15 minutes)
const totalSeconds = isValidTimer(targetMinutes)
  ? Number(targetMinutes.trim()) * 60
  : 15 * 60;

// secondsLeft: remaining countdown seconds on practice.html
let secondsLeft = totalSeconds;

// challengeTime: picks a random second between 15% and 85% of the countdown to trigger the interruption
const minTrigger = Math.floor(totalSeconds * 0.15);
const maxTrigger = Math.floor(totalSeconds * 0.85);
const challengeTime =
  maxTrigger > minTrigger
    ? Math.floor(Math.random() * (maxTrigger - minTrigger + 1)) + minTrigger
    : Math.floor(totalSeconds / 2);

// currentChallengeIndex: which interruption the presenter is practicing right now
let currentChallengeIndex = 0;
if (typeof challenges !== "undefined" && challenges.length > 0) {
  currentChallengeIndex = Math.floor(Math.random() * challenges.length);
}

// challengeAccepted: tracks whether the presenter clicked "Challenge Accepted" to stop the bounce
let challengeAccepted = false;

// selectedSetting: tracks which room background picture the user chose on index.html
let selectedSetting = localStorage.getItem("selectedSetting") || "classroom";

// Find elements across index.html, practice.html, and report.html
const noSlidesBtn = document.getElementById("no-slides-btn");
const uploadStatus = document.getElementById("upload-status");
const startPracticeLink = document.getElementById("start-practice-link");

const practiceTimeInput = document.getElementById("practice-time");
const timerStatus = document.getElementById("timer-status");
const timeDisplay = document.getElementById("time-display");

const settingButtons = document.querySelectorAll(".setting-button");
const practiceGrid = document.getElementById("practice-grid");
const slideCard = document.getElementById("slide-card");
const settingCard = document.getElementById("setting-card");
const settingLabel = document.getElementById("setting-label");

const challengeDisplay = document.getElementById("challenge-display");
const challengeCount = document.getElementById("challenge-count");
const shuffleButton = document.getElementById("shuffle-button");

const slideCount = document.getElementById("slide-count");
const slideTitle = document.getElementById("slide-title");
const nextButton = document.getElementById("next-button");
const endButton = document.getElementById("end-button");
const message = document.getElementById("message");

const reportSetting = document.getElementById("report-setting");
const reportSlides = document.getElementById("report-slides");
const reportTimer = document.getElementById("report-timer");
const reportChallengeName = document.getElementById("report-challenge-name");
const reportChallengeDesc = document.getElementById("report-challenge-desc");
const reportChallengeStatus = document.getElementById("report-challenge-status");

// Save current session details to localStorage so report.html stays in sync
function saveSessionSummary() {
  const isChallengeTriggered = secondsLeft <= challengeTime;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  localStorage.setItem("lastPracticedMinutes", String(elapsedMinutes));
  localStorage.setItem("lastPracticeMode", practiceMode);
  localStorage.setItem("lastSlideReached", String(currentSlide));
  localStorage.setItem("lastTotalSlides", String(totalSlides));
  localStorage.setItem("lastChallengeAccepted", String(challengeAccepted));

  if (
    typeof challenges !== "undefined" &&
    challenges[currentChallengeIndex] &&
    isChallengeTriggered
  ) {
    localStorage.setItem(
      "lastChallengeName",
      challenges[currentChallengeIndex].name
    );
    localStorage.setItem(
      "lastChallengeDesc",
      challenges[currentChallengeIndex].description
    );
  } else {
    localStorage.removeItem("lastChallengeName");
    localStorage.removeItem("lastChallengeDesc");
  }
}

// render() draws the mode status, timer, background theme, timer-triggered challenge, and report
function render() {
  // 0. Show active practice mode on index.html
  if (uploadStatus) {
    uploadStatus.textContent =
      "Mode: Practicing without slides (room background + timed challenge).";
  }

  // 1. Keep the input box on index.html synced with saved state
  if (practiceTimeInput && practiceTimeInput.value !== targetMinutes) {
    practiceTimeInput.value = targetMinutes;
  }

  // 2. Show confirmation or empty-box guidance on index.html using isValidTimer()
  if (timerStatus) {
    if (isValidTimer(targetMinutes)) {
      timerStatus.textContent =
        "Timer set to " + targetMinutes.trim() + " minutes.";
    } else {
      timerStatus.textContent =
        "Enter a practice time between 1 and 60 minutes.";
    }
  }

  // Highlight the selected setting button on index.html
  settingButtons.forEach((button) => {
    if (button.dataset.setting === selectedSetting) {
      button.classList.add("is-selected");
    } else {
      button.classList.remove("is-selected");
    }
  });

  // Toggle between "no-slides" (background + timer + challenge only) and "slides" layout on practice.html
  if (practiceGrid && slideCard) {
    if (practiceMode === "no-slides") {
      slideCard.hidden = true;
      practiceGrid.classList.add("no-slides-mode");
    } else {
      slideCard.hidden = false;
      practiceGrid.classList.remove("no-slides-mode");
    }
  }

  // Apply the selected background picture AND update the label text on practice.html
  if (settingCard) {
    settingCard.classList.remove(
      "bg-classroom",
      "bg-pitch",
      "bg-thesis",
      "bg-others"
    );
    settingCard.classList.add("bg-" + selectedSetting);

    if (settingLabel) {
      const names = {
        classroom: "Class presentation",
        pitch: "Pitch",
        thesis: "Thesis / Research",
        others: "Others",
      };
      settingLabel.textContent =
        "Setting: " + (names[selectedSetting] || "Class presentation");
    }
  }

  // 3. Draw the live MM:SS countdown in the header of practice.html
  if (timeDisplay) {
    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;
    const formattedSeconds = seconds < 10 ? "0" + seconds : seconds;

    if (secondsLeft === 0) {
      timeDisplay.textContent = "0:00 (Time's up!)";
    } else {
      timeDisplay.textContent = minutes + ":" + formattedSeconds;
    }
  }

  // 4. Reveal the challenge card once the countdown hits challengeTime (random timestamp)
  if (challengeDisplay && typeof challenges !== "undefined") {
    const isChallengeTriggered = secondsLeft <= challengeTime;

    challengeDisplay.innerHTML = "";
    challengeDisplay.hidden = !isChallengeTriggered;

    if (challengeCount) {
      challengeCount.hidden = !isChallengeTriggered;
    }
    if (shuffleButton) {
      shuffleButton.hidden = !isChallengeTriggered;
    }

    challenges.forEach(function (challenge, index) {
      if (index === currentChallengeIndex) {
        const challengeDiv = document.createElement("div");
        challengeDiv.className = challengeAccepted
          ? "challenge is-accepted"
          : "challenge";

        const challengeName = document.createElement("h2");
        challengeName.textContent = challenge.name;

        const challengeDesc = document.createElement("p");
        challengeDesc.textContent = challenge.description;

        const acceptBtn = document.createElement("button");
        acceptBtn.type = "button";
        acceptBtn.id = "accept-challenge-btn";
        acceptBtn.className = "btn";
        acceptBtn.textContent = challengeAccepted
          ? "Challenge Accepted ✓"
          : "Challenge Accepted";
        acceptBtn.disabled = challengeAccepted;

        challengeDiv.appendChild(challengeName);
        challengeDiv.appendChild(challengeDesc);
        challengeDiv.appendChild(acceptBtn);

        challengeDisplay.appendChild(challengeDiv);
      }
    });

    if (challengeCount) {
      challengeCount.textContent =
        "Challenge #" + (currentChallengeIndex + 1) + " of " + challenges.length;
    }

    saveSessionSummary();
  }

  // 5. Draw slide progress (when slide card is visible) and End Practice button visibility
  if (slideCount) {
    slideCount.textContent = "Slide " + currentSlide + " of " + totalSlides;
  }

  if (slideTitle) {
    slideTitle.textContent = "Slide " + currentSlide;
  }

  if (practiceMode === "no-slides") {
    if (endButton) {
      endButton.style.display = "inline-flex";
    }
  } else if (nextButton && message) {
    if (currentSlide === totalSlides) {
      nextButton.style.display = "none";
      if (endButton) {
        endButton.style.display = "inline-flex";
      }
      message.textContent =
        "You reached the last slide! Click End Practice to view your report.";
    } else {
      nextButton.style.display = "inline-flex";
      if (endButton) {
        endButton.style.display = "none";
      }
      message.textContent =
        "Keep going! You are currently on slide " + currentSlide + ".";
    }
  }

  // 6. Populate report.html with the real session data saved from practice.html
  if (reportChallengeName && reportChallengeDesc) {
    const savedName = localStorage.getItem("lastChallengeName");
    const savedDesc = localStorage.getItem("lastChallengeDesc");
    const wasAccepted = localStorage.getItem("lastChallengeAccepted") === "true";
    const savedMode = localStorage.getItem("lastPracticeMode") || "no-slides";
    const savedSlide = localStorage.getItem("lastSlideReached") || "1";
    const savedTotal = localStorage.getItem("lastTotalSlides") || "15";
    const names = {
      classroom: "Class presentation",
      pitch: "Pitch",
      thesis: "Thesis / Research",
      others: "Others",
    };

    if (reportSetting) {
      reportSetting.textContent =
        "Setting: " + (names[selectedSetting] || "Class presentation");
    }
    if (reportSlides) {
      reportSlides.textContent =
        savedMode === "no-slides"
          ? "Mode: Practice without slides"
          : "Slides completed: " + savedSlide + " of " + savedTotal;
    }
    if (reportTimer) {
      const displayMins = isValidTimer(targetMinutes)
        ? targetMinutes.trim()
        : "15";
      reportTimer.textContent = "Target time: " + displayMins + " minutes";
    }

    if (savedName) {
      reportChallengeName.textContent = savedName;
      reportChallengeDesc.textContent = savedDesc || "";
      if (reportChallengeStatus) {
        reportChallengeStatus.textContent = wasAccepted
          ? "Status: Challenge accepted and handled during practice."
          : "Status: Challenge appeared (not marked accepted).";
      }
    } else {
      reportChallengeName.textContent = "No challenge triggered yet";
      reportChallengeDesc.textContent =
        "You ended practice before the random timer challenge appeared.";
      if (reportChallengeStatus) {
        reportChallengeStatus.textContent = "";
      }
    }
  }
}

// Clicking "Practice without slides" saves "no-slides" mode and opens practice.html immediately
if (noSlidesBtn) {
  noSlidesBtn.addEventListener("click", () => {
    practiceMode = "no-slides";
    localStorage.setItem("practiceMode", practiceMode);
    window.location.href = "practice.html";
  });
}

// Clicking "Start Practice" also uses "no-slides" mode while slide upload is marked Coming soon
if (startPracticeLink) {
  startPracticeLink.addEventListener("click", () => {
    practiceMode = "no-slides";
    localStorage.setItem("practiceMode", practiceMode);
  });
}

// Stop the bounce animation and mark the current challenge as accepted
if (challengeDisplay) {
  challengeDisplay.addEventListener("click", (event) => {
    if (event.target && event.target.id === "accept-challenge-btn") {
      challengeAccepted = true;
      render();
    }
  });
}

// "input" event: reads event.target.value from #practice-time on index.html and redraws
if (practiceTimeInput) {
  practiceTimeInput.addEventListener("input", (event) => {
    targetMinutes = event.target.value;
    localStorage.setItem("targetMinutes", targetMinutes);
    render();
  });
}

// "click" event: saves the selected presentation setting on index.html and redraws
settingButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedSetting = button.dataset.setting;
    localStorage.setItem("selectedSetting", selectedSetting);
    render();
  });
});

// Start the 1-second countdown automatically when practice.html loads
if (timeDisplay) {
  const countdownInterval = setInterval(() => {
    if (secondsLeft > 0) {
      secondsLeft = secondsLeft - 1;
      render();
    } else {
      clearInterval(countdownInterval);
      render();
    }
  }, 1000);
}

// Pick a new random challenge index (avoiding back-to-back repeats) and reset accepted state
if (shuffleButton) {
  shuffleButton.addEventListener("click", () => {
    if (typeof challenges !== "undefined" && challenges.length > 1) {
      let nextIndex = Math.floor(Math.random() * challenges.length);
      while (nextIndex === currentChallengeIndex) {
        nextIndex = Math.floor(Math.random() * challenges.length);
      }
      currentChallengeIndex = nextIndex;
      challengeAccepted = false;
    }
    render();
  });
}

// Advance slide state (when slide deck is visible)
if (nextButton) {
  nextButton.addEventListener("click", () => {
    if (currentSlide < totalSlides) {
      currentSlide = currentSlide + 1;
    }
    render();
  });
}

// Initial render on page load
render();
