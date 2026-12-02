// ============================================
// Geladeira Coca-Cola em Comodato — Script
// ============================================

(function () {
  'use strict';

  // --- Menu mobile ---
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  const header = document.getElementById('header');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      const isOpen = navLinks.classList.contains('open');
      navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', !isOpen);
    });

    // Fecha o menu ao clicar em um link
    document.querySelectorAll('.nav-links a').forEach(function (link) {
      link.addEventListener('click', function () {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // --- Efeito de scroll no header ---
  let lastScrollY = window.scrollY;
  window.addEventListener('scroll', function () {
    const currentScrollY = window.scrollY;
    if (currentScrollY > 50) {
      header.style.boxShadow = '0 4px 20px rgba(0,0,0,0.08)';
    } else {
      header.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)';
    }
    lastScrollY = currentScrollY;
  });

  // --- FAQ Accordion ---
  const faqQuestions = document.querySelectorAll('.faq-question');
  faqQuestions.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      const answer = btn.nextElementSibling;
      const icon = btn.querySelector('svg');

      // Fecha outros itens abertos
      faqQuestions.forEach(function (otherBtn) {
        if (otherBtn !== btn) {
          otherBtn.setAttribute('aria-expanded', 'false');
          const otherAnswer = otherBtn.nextElementSibling;
          const otherIcon = otherBtn.querySelector('svg');
          if (otherAnswer) otherAnswer.hidden = true;
          if (otherIcon) otherIcon.style.transform = 'rotate(0deg)';
        }
      });

      // Alterna o item atual
      btn.setAttribute('aria-expanded', !isOpen);
      if (answer) answer.hidden = isOpen;
      if (icon) icon.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
    });
  });

  // --- Scroll suave para âncoras internas ---
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // --- Botões WhatsApp com rastreamento simples ---
  const whatsappLinks = document.querySelectorAll('a[href*="wa.me"]');
  whatsappLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      const btnText = this.querySelector('span')?.textContent || this.textContent || 'WhatsApp';
      console.log('Clique no WhatsApp:', btnText.trim());
      // Aqui você pode integrar com Google Analytics, Meta Pixel, etc.
    });
  });

  // --- Botão "Quero meu geladeira" do hero ---
  const heroWhatsApp = document.querySelector('.hero-actions .btn-whatsapp');
  if (heroWhatsApp) {
    heroWhatsApp.addEventListener('click', function () {
      console.log('CTA Hero: Quero minha geladeira');
    });
  }

  // --- Animação de entrada simples (fade-in ao rolar) ---
  const observerOptions = { threshold: 0.15, rootMargin: '0px 0px -50px 0px' };
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll('.step-card, .model-card, .condition-card, .faq-item').forEach(function (el) {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });

  // Classe .visible adicionada via JS
  const style = document.createElement('style');
  style.textContent = `
    .visible {
      opacity: 1 !important;
      transform: translateY(0) !important;
    }
  `;
  document.head.appendChild(style);

})();
