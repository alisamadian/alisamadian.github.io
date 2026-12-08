(() => {
    "use strict";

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

    function initAbstractToggles() {
        const toggles = document.querySelectorAll(".abstract-toggle");
        toggles.forEach((button) => {
            const targetId = button.getAttribute("aria-controls");
            const panel = targetId ? document.getElementById(targetId) : null;
            if (!panel) return;

            button.addEventListener("click", () => {
                const isExpanded = button.getAttribute("aria-expanded") === "true";
                button.setAttribute("aria-expanded", String(!isExpanded));
                panel.hidden = isExpanded;
                button.textContent = isExpanded
                    ? "Read thesis methodology & findings"
                    : "Hide thesis details";
            });
        });
    }

    function initCopyEmail() {
        const copyBtn = document.querySelector("[data-copy-email]");
        const feedback = document.querySelector(".copy-feedback");
        if (!copyBtn) return;

        let feedbackTimer = null;

        const showFeedback = (message) => {
            if (!feedback) return;
            feedback.textContent = message;
            window.clearTimeout(feedbackTimer);
            feedbackTimer = window.setTimeout(() => {
                feedback.textContent = "";
            }, 2200);
        };

        copyBtn.addEventListener("click", async () => {
            const email = copyBtn.getAttribute("data-copy-email");
            if (!email) return;

            try {
                if (navigator.clipboard && window.isSecureContext) {
                    await navigator.clipboard.writeText(email);
                } else {
                    const helper = document.createElement("textarea");
                    helper.value = email;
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

    function initCertificateLightbox() {
        const lightbox = document.getElementById("certificate-lightbox");
        const lightboxDialog = lightbox ? lightbox.querySelector(".lightbox-dialog") : null;
        const lightboxStage = document.getElementById("lightbox-stage");
        const lightboxImg = document.getElementById("lightbox-img");
        const certificatesGrid = document.getElementById("certificates-grid");
        if (!lightbox || !lightboxStage || !lightboxImg || !certificatesGrid) return;

        const zoomInBtn = lightbox.querySelector('[data-zoom="in"]');
        const zoomOutBtn = lightbox.querySelector('[data-zoom="out"]');
        const zoomResetBtn = lightbox.querySelector('[data-zoom="reset"]');
        const closeBtn = lightbox.querySelector(".lightbox-close");

        const MIN_ZOOM = 1;
        const MAX_ZOOM = 3;
        const ZOOM_STEP = 0.5;

        let lastTrigger = null;
        let zoomLevel = MIN_ZOOM;
        let baseWidth = 0;
        let baseHeight = 0;

        const updateZoomControls = () => {
            if (zoomOutBtn) zoomOutBtn.disabled = zoomLevel <= MIN_ZOOM;
            if (zoomInBtn) zoomInBtn.disabled = zoomLevel >= MAX_ZOOM;
            if (zoomResetBtn) {
                zoomResetBtn.textContent = `${Math.round(zoomLevel * 100)}%`;
                zoomResetBtn.disabled = zoomLevel === MIN_ZOOM;
            }
        };

        const calculateBaseSize = () => {
            if (!lightboxImg.naturalWidth || !lightboxImg.naturalHeight) return;

            const stageStyle = window.getComputedStyle(lightboxStage);
            const padX = parseFloat(stageStyle.paddingLeft) + parseFloat(stageStyle.paddingRight);
            const padY = parseFloat(stageStyle.paddingTop) + parseFloat(stageStyle.paddingBottom);
            const availWidth = Math.max(160, lightboxStage.clientWidth - padX);
            const availHeight = Math.max(160, lightboxStage.clientHeight - padY);

            const fitRatio = Math.min(
                availWidth / lightboxImg.naturalWidth,
                availHeight / lightboxImg.naturalHeight,
                1
            );

            baseWidth = lightboxImg.naturalWidth * fitRatio;
            baseHeight = lightboxImg.naturalHeight * fitRatio;
        };

        const applyZoom = (nextZoom, { preserveCenter = true } = {}) => {
            const prevWidth = lightboxImg.offsetWidth || baseWidth;
            const prevHeight = lightboxImg.offsetHeight || baseHeight;
            const centerXRatio = prevWidth > 0
                ? (lightboxStage.scrollLeft + lightboxStage.clientWidth / 2 - lightboxImg.offsetLeft) / prevWidth
                : 0.5;
            const centerYRatio = prevHeight > 0
                ? (lightboxStage.scrollTop + lightboxStage.clientHeight / 2 - lightboxImg.offsetTop) / prevHeight
                : 0.5;

            zoomLevel = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));

            if (baseWidth > 0 && baseHeight > 0) {
                const newWidth = Math.round(baseWidth * zoomLevel);
                const newHeight = Math.round(baseHeight * zoomLevel);
                lightboxImg.style.width = `${newWidth}px`;
                lightboxImg.style.height = `${newHeight}px`;

                if (preserveCenter && zoomLevel > MIN_ZOOM) {
                    lightboxStage.scrollLeft = Math.max(
                        0,
                        lightboxImg.offsetLeft + centerXRatio * newWidth - lightboxStage.clientWidth / 2
                    );
                    lightboxStage.scrollTop = Math.max(
                        0,
                        lightboxImg.offsetTop + centerYRatio * newHeight - lightboxStage.clientHeight / 2
                    );
                } else if (zoomLevel === MIN_ZOOM) {
                    lightboxStage.scrollTop = 0;
                    lightboxStage.scrollLeft = 0;
                }
            }

            updateZoomControls();
        };

        const closeLightbox = () => {
            lightbox.hidden = true;
            document.body.classList.remove("lightbox-open");
            lightboxImg.removeAttribute("src");
            lightboxImg.alt = "";
            lightboxImg.style.width = "";
            lightboxImg.style.height = "";
            baseWidth = 0;
            baseHeight = 0;
            zoomLevel = MIN_ZOOM;
            updateZoomControls();

            if (lastTrigger) {
                lastTrigger.focus();
                lastTrigger = null;
            }
        };

        lightboxImg.addEventListener("load", () => {
            if (lightbox.hidden) return;
            calculateBaseSize();
            applyZoom(MIN_ZOOM, { preserveCenter: false });
        });

        certificatesGrid.addEventListener("click", (event) => {
            const trigger = event.target.closest("[data-cert-src]");
            if (!trigger) return;

            lastTrigger = trigger;
            const src = trigger.getAttribute("data-cert-src") || "";
            const alt = trigger.getAttribute("data-cert-alt") || "Workshop Certificate";

            zoomLevel = MIN_ZOOM;
            baseWidth = 0;
            baseHeight = 0;
            lightboxImg.style.width = "";
            lightboxImg.style.height = "";
            lightboxImg.alt = alt;
            lightbox.hidden = false;
            document.body.classList.add("lightbox-open");
            updateZoomControls();

            lightboxImg.src = src;
            if (lightboxImg.complete && lightboxImg.naturalWidth > 0) {
                calculateBaseSize();
                applyZoom(MIN_ZOOM, { preserveCenter: false });
            }

            if (closeBtn) closeBtn.focus();
        });

        if (zoomInBtn) {
            zoomInBtn.addEventListener("click", () => applyZoom(zoomLevel + ZOOM_STEP));
        }

        if (zoomOutBtn) {
            zoomOutBtn.addEventListener("click", () => applyZoom(zoomLevel - ZOOM_STEP));
        }

        if (zoomResetBtn) {
            zoomResetBtn.addEventListener("click", () => applyZoom(MIN_ZOOM, { preserveCenter: false }));
        }

        lightbox.addEventListener("click", (event) => {
            if (event.target === lightboxDialog) {
                closeLightbox();
                return;
            }

            if (event.target === lightboxStage) {
                // Ignore clicks on the stage scrollbars when zoomed in.
                const rect = lightboxStage.getBoundingClientRect();
                const inScrollableViewport =
                    event.clientX <= rect.left + lightboxStage.clientWidth &&
                    event.clientY <= rect.top + lightboxStage.clientHeight;
                if (inScrollableViewport) {
                    closeLightbox();
                }
                return;
            }

            if (event.target.closest("[data-lightbox-close]")) {
                closeLightbox();
            }
        });

        window.addEventListener("resize", () => {
            if (lightbox.hidden) return;
            calculateBaseSize();
            applyZoom(zoomLevel, { preserveCenter: false });
        });

        document.addEventListener("keydown", (event) => {
            if (lightbox.hidden) return;
            if (event.key === "Escape") {
                closeLightbox();
            } else if (event.key === "+" || event.key === "=") {
                applyZoom(zoomLevel + ZOOM_STEP);
            } else if (event.key === "-") {
                applyZoom(zoomLevel - ZOOM_STEP);
            } else if (event.key === "0") {
                applyZoom(MIN_ZOOM, { preserveCenter: false });
            }
        });
    }

    function initFooterYear() {
        const yearEl = document.getElementById("current-year");
        if (yearEl) {
            const year = Math.max(2026, new Date().getFullYear());
            yearEl.textContent = String(year);
        }
    }

    document.addEventListener("DOMContentLoaded", () => {
        initNavigation();
        initScrollSpy();
        initAbstractToggles();
        initCopyEmail();
        initScrollReveal();
        initCertificateLightbox();
        initFooterYear();
    });
})();
