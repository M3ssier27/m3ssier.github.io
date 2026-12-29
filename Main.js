const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const pointerCanHover = window.matchMedia('(hover: hover) and (pointer: fine)');
const navigationLinks = [...document.querySelectorAll('.site-nav a')];
const destinationSections = navigationLinks.map(link => document.getElementById(link.hash.slice(1)));
const progress = document.querySelector('.scroll-progress');
let updatePending = false;
let currentSection;

function updateNavigation() {
    const pageHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollRatio = pageHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / pageHeight)) : 0;
    const readingLine = window.innerHeight * .28;
    const activeSection = destinationSections.findLast(section => section.getBoundingClientRect().top <= readingLine)
        ?? destinationSections[0];
    const section = scrollRatio >= .995 ? destinationSections.at(-1) : activeSection;
    progress.style.setProperty('--progress', scrollRatio);

    if (section !== currentSection) {
        navigationLinks.forEach(link => {
            if (link.hash === '#' + section.id) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
        currentSection = section;
    }
    updatePending = false;
}

function queueNavigationUpdate() {
    if (updatePending) return;
    updatePending = true;
    window.requestAnimationFrame(updateNavigation);
}

window.addEventListener('scroll', queueNavigationUpdate, { passive: true });
window.addEventListener('resize', queueNavigationUpdate);
window.addEventListener('load', queueNavigationUpdate);
updateNavigation();

if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
        }
    }, { threshold: .13 });

    document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
}

const featureMedia = document.querySelector('[data-pointer-media]');

featureMedia.addEventListener('pointermove', event => {
    if (reducedMotion.matches || !pointerCanHover.matches) return;
    const { left, top, width, height } = featureMedia.getBoundingClientRect();
    const x = ((event.clientX - left) / width - .5) * 14;
    const y = ((event.clientY - top) / height - .5) * 10;
    featureMedia.style.setProperty('--image-x', x + 'px');
    featureMedia.style.setProperty('--image-y', y + 'px');
});

featureMedia.addEventListener('pointerleave', () => {
    featureMedia.style.removeProperty('--image-x');
    featureMedia.style.removeProperty('--image-y');
});

for (const gallery of document.querySelectorAll('[data-gallery]')) {
    const galleryControls = gallery.querySelector('.gallery-controls');
    const galleryFrames = [...gallery.querySelectorAll('.gallery-frame')];
    const galleryButtons = [...galleryControls.querySelectorAll('button')];

    function selectCapture(frameId) {
        galleryFrames.forEach(frame => {
            const selected = frame.id === frameId;
            frame.hidden = !selected;
            frame.classList.toggle('is-active', selected);
        });
        galleryButtons.forEach(button => {
            button.setAttribute('aria-pressed', String(button.getAttribute('aria-controls') === frameId));
        });
    }

    galleryControls.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (button) selectCapture(button.getAttribute('aria-controls'));
    });

    selectCapture(galleryFrames[0].id);
    galleryControls.hidden = false;
}

const lightbox = document.querySelector('.lightbox');
const lightboxImage = lightbox.querySelector('img');
const lightboxCaption = lightbox.querySelector('p');
let lightboxTrigger;

if (typeof lightbox.showModal === 'function') {
    document.addEventListener('click', event => {
        const trigger = event.target.closest('[data-gallery] [data-enlarge]');
        if (!trigger || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();

        lightboxTrigger = trigger;
        lightboxImage.src = trigger.href;
        lightboxImage.alt = trigger.querySelector('img').alt;
        lightboxCaption.textContent = trigger.closest('figure').querySelector('figcaption').textContent;
        lightbox.showModal();
    });

    lightbox.querySelector('button').addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', event => {
        if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('close', () => lightboxTrigger?.focus());
}

if (typeof englishTranslations !== 'undefined') {
    const languageSwitch = document.querySelector('[data-language-switch]');
    const languageButtons = [...languageSwitch.querySelectorAll('button')];
    const languageKey = 'portfolio-language';
    const localizedText = [...document.querySelectorAll('[data-i18n]')].flatMap(element => {
        const translations = [englishTranslations[element.dataset.i18n]].flat();
        const textNodes = [...element.childNodes].filter(node =>
            node.nodeType === Node.TEXT_NODE && node.data.trim()
        );

        return textNodes.map((node, index) => {
            const spanish = node.data;
            const english = spanish.replace(spanish.trim(), () => translations[index]);
            return language => { node.data = language === 'en' ? english : spanish; };
        });
    });
    const localizedAttributes = [
        ['data-i18n-label', 'aria-label'],
        ['data-i18n-alt', 'alt'],
        ['data-i18n-content', 'content'],
    ].flatMap(([marker, attribute]) =>
        [...document.querySelectorAll('[' + marker + ']')].map(element => {
            const spanish = element.getAttribute(attribute);
            const english = englishTranslations[element.getAttribute(marker)];
            return language => element.setAttribute(attribute, language === 'en' ? english : spanish);
        })
    );

    function applyLanguage(language) {
        document.documentElement.lang = language;
        localizedText.forEach(translate => translate(language));
        localizedAttributes.forEach(translate => translate(language));
        languageButtons.forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.language === language));
        });
        queueNavigationUpdate();
    }

    let initialLanguage = 'es';
    try {
        if (localStorage.getItem(languageKey) === 'en') initialLanguage = 'en';
    } catch {
        // Language switching still works when browser storage is unavailable.
    }
    applyLanguage(initialLanguage);
    languageSwitch.hidden = false;

    languageSwitch.addEventListener('click', event => {
        const button = event.target.closest('button[data-language]');
        if (!button) return;
        const language = button.dataset.language;
        applyLanguage(language);
        try {
            localStorage.setItem(languageKey, language);
        } catch {
            // The selected language applies to the current page.
        }
    });
}

