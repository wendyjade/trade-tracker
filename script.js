const segments = document.querySelectorAll(".segment");
const calendarCards = document.querySelectorAll(".day-card[data-currency]");

segments.forEach((segment) => {
  segment.addEventListener("click", () => {
    segments.forEach((item) => item.classList.remove("active"));
    segment.classList.add("active");

    const mode = segment.dataset.mode;
    calendarCards.forEach((card) => {
      const value = card.dataset[mode];
      const display = card.querySelector("strong");

      if (display && value) {
        display.textContent = value;
      }
    });
  });
});
