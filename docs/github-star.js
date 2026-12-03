const githubStar = document.querySelector(".github-star");

async function showGitHubStarCount() {
  try {
    const response = await fetch("https://api.github.com/repos/f0rr0/hinge-mcp", {
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) return;
    const { stargazers_count: stars } = await response.json();
    if (!Number.isSafeInteger(stars) || stars < 0) return;

    const count = githubStar.querySelector(".github-star-count");
    count.textContent = new Intl.NumberFormat("en", { notation: "compact" }).format(stars);
    githubStar.setAttribute("aria-label", `Star on GitHub, ${stars.toLocaleString("en")} ${stars === 1 ? "star" : "stars"}`);
    count.hidden = false;
  } catch {
    // The Star link remains usable without a count.
  }
}

showGitHubStarCount();
