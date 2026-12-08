(() => {
    "use strict";

    function initThemeToggle() {
        const toggleBtn = document.getElementById("theme-toggle");
        const themeMeta = document.querySelector('meta[name="theme-color"]');
        if (!toggleBtn) return;

        const applyTheme = (theme, persist = false) => {
            document.documentElement.setAttribute("data-theme", theme);
            const isDark = theme === "dark";
            toggleBtn.setAttribute("aria-pressed", String(isDark));
            toggleBtn.setAttribute(
                "aria-label",
                isDark ? "Switch to light mode" : "Switch to dark mode"
            );
            toggleBtn.setAttribute(
                "title",
                isDark ? "Switch to light mode" : "Switch to dark mode"
            );
            if (themeMeta) {
                themeMeta.setAttribute("content", isDark ? "#0d1117" : "#faf8f5");
            }
            if (persist) {
                try {
                    window.localStorage.setItem("portfolio-theme", theme);
                } catch {
                    // Ignore storage failures in restricted browsing contexts.
                }
            }
        };

        const currentTheme = document.documentElement.getAttribute("data-theme") === "dark"
            ? "dark"
            : "light";
        applyTheme(currentTheme, false);

        toggleBtn.addEventListener("click", () => {
            const nextTheme = document.documentElement.getAttribute("data-theme") === "dark"
                ? "light"
                : "dark";
            applyTheme(nextTheme, true);
        });
    }

    function initNavigation() {
        const header = document.querySelector(".site-header");
        const navToggle = document.querySelector(".nav-toggle");
        const primaryNav = document.getElementById("primary-nav");
        const navLinks = Array.from(document.querySelectorAll(".nav-link"));

        if (!navToggle || !primaryNav) return;

        const setMenuOpen = (isOpen) => {
            navToggle.setAttribute("aria-expanded", String(isOpen));
            primaryNav.classList.toggle("is-open", isOpen);
        };

        navToggle.addEventListener("click", () => {
            const expanded = navToggle.getAttribute("aria-expanded") === "true";
            setMenuOpen(!expanded);
        });

        navLinks.forEach((link) => {
            link.addEventListener("click", () => setMenuOpen(false));
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                setMenuOpen(false);
            }
        });

        document.addEventListener("click", (event) => {
            if (header && !header.contains(event.target)) {
                setMenuOpen(false);
            }
        });
    }

    function initScrollSpy() {
        const navLinks = Array.from(document.querySelectorAll(".nav-link"));
        if (!("IntersectionObserver" in window) || navLinks.length === 0) return;

        const linkById = new Map();
        navLinks.forEach((link) => {
            const href = link.getAttribute("href");
            if (href && href.startsWith("#")) {
                linkById.set(href.slice(1), link);
            }
        });

        const sections = Array.from(document.querySelectorAll("main section[id]"))
            .filter((section) => linkById.has(section.id));

        if (sections.length === 0) return;

        const setActiveLink = (id) => {
            navLinks.forEach((link) => link.classList.remove("is-active"));
            const active = linkById.get(id);
            if (active) active.classList.add("is-active");
        };

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

                if (visible.length > 0) {
                    setActiveLink(visible[0].target.id);
                }
            },
            {
                rootMargin: "-25% 0px -55% 0px",
                threshold: [0.1, 0.4, 0.7]
            }
        );

        sections.forEach((section) => observer.observe(section));
    }

    function initProjectFilters() {
        const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
        const projectCards = Array.from(document.querySelectorAll(".project-card"));
        if (filterButtons.length === 0 || projectCards.length === 0) return;

        const applyFilter = (category) => {
            filterButtons.forEach((btn) => {
                const isActive = btn.getAttribute("data-filter") === category;
                btn.setAttribute("aria-pressed", String(isActive));
            });

            projectCards.forEach((card) => {
                const categories = (card.getAttribute("data-categories") || "")
                    .split(/\s+/)
                    .filter(Boolean);
                const matches = category === "all" || categories.includes(category);
                card.hidden = !matches;
            });
        };

        filterButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                const category = btn.getAttribute("data-filter") || "all";
                applyFilter(category);
            });
        });
    }

    function initAbstractToggles() {
        const toggles = document.querySelectorAll(".abstract-toggle");
        toggles.forEach((button) => {
            const targetId = button.getAttribute("aria-controls");
            const panel = targetId ? document.getElementById(targetId) : null;
            if (!panel) return;

            const closedLabel = button.getAttribute("data-closed-label") || button.textContent.trim();
            const openLabel = button.getAttribute("data-open-label") || "Hide details";

            button.addEventListener("click", () => {
                const isExpanded = button.getAttribute("aria-expanded") === "true";
                button.setAttribute("aria-expanded", String(!isExpanded));
                panel.hidden = isExpanded;
                button.textContent = isExpanded ? closedLabel : openLabel;
            });
        });
    }

    function initCopyButtons() {
        const copyButtons = document.querySelectorAll("[data-copy-text]");
        if (copyButtons.length === 0) return;

        copyButtons.forEach((button) => {
            let feedbackTimer = null;
            const feedbackId = button.getAttribute("data-feedback-target");
            const feedbackEl = feedbackId
                ? document.getElementById(feedbackId)
                : button.parentElement?.querySelector(".copy-feedback");

            const showFeedback = (message) => {
                if (!feedbackEl) return;
                feedbackEl.textContent = message;
                window.clearTimeout(feedbackTimer);
                feedbackTimer = window.setTimeout(() => {
                    feedbackEl.textContent = "";
                }, 2200);
            };

            button.addEventListener("click", async () => {
                const value = button.getAttribute("data-copy-text");
                if (!value) return;

                try {
                    if (navigator.clipboard && window.isSecureContext) {
                        await navigator.clipboard.writeText(value);
                    } else {
                        const helper = document.createElement("textarea");
                        helper.value = value;
                        helper.setAttribute("readonly", "");
                        helper.style.position = "fixed";
                        helper.style.opacity = "0";
                        document.body.appendChild(helper);
                        helper.select();
                        document.execCommand("copy");
                        document.body.removeChild(helper);
                    }
                    showFeedback("Copied");
                } catch {
                    showFeedback("Copy failed");
                }
            });
        });
    }

    function initScrollReveal() {
        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (prefersReduced || !("IntersectionObserver" in window)) return;

        const sections = Array.from(document.querySelectorAll("main > section:not(.hero)"));
        if (sections.length === 0) return;

        document.documentElement.classList.add("js-ready");
        sections.forEach((section) => section.setAttribute("data-reveal", ""));

        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08 }
        );

        sections.forEach((section) => observer.observe(section));
    }

    function initFooterYear() {
        const yearEl = document.getElementById("current-year");
        if (yearEl) {
            const year = Math.max(2026, new Date().getFullYear());
            yearEl.textContent = String(year);
        }
    }

    document.addEventListener("DOMContentLoaded", () => {
        initThemeToggle();
        initNavigation();
        initScrollSpy();
        initProjectFilters();
        initAbstractToggles();
        initCopyButtons();
        initScrollReveal();
        initFooterYear();
    });
})();
