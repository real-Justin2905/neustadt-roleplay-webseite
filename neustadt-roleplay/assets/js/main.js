const DISCORD_LINK = "DISCORD_LINK";
const SERVER_CONNECT_LINK = "SERVER_CONNECT_LINK";
const BEWERBUNGS_LINK = "BEWERBUNGS_LINK";
const SUPPORT_TICKET_LINK = "SUPPORT_TICKET_LINK";

document.addEventListener("DOMContentLoaded", () => {
    const burger = document.querySelector(".burger");
    const navLinks = document.querySelector(".nav-links");

    if (burger && navLinks) {
        burger.addEventListener("click", () => {
            navLinks.classList.toggle("open");
            document.body.classList.toggle("menu-open");
        });

        navLinks.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {
                navLinks.classList.remove("open");
                document.body.classList.remove("menu-open");
            });
        });
    }

    document.querySelectorAll("[data-link='discord']").forEach((el) => el.href = DISCORD_LINK);
    document.querySelectorAll("[data-link='connect']").forEach((el) => el.href = SERVER_CONNECT_LINK);
    document.querySelectorAll("[data-link='bewerbung']").forEach((el) => el.href = BEWERBUNGS_LINK);
    document.querySelectorAll("[data-link='support']").forEach((el) => el.href = SUPPORT_TICKET_LINK);

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
            }
        });
    }, { threshold: 0.12 });

    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

    document.querySelectorAll(".faq-question").forEach((button) => {
        button.addEventListener("click", () => {
            button.closest(".faq-item").classList.toggle("open");
        });
    });
});