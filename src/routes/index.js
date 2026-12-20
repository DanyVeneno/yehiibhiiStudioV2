import { Router } from "express";
import { footerGroups, socialLinks, tools } from "../data/site.js";

const router = Router();
const pages = new Set();
function page(path, handler) {
  pages.add(path);
  router.get(path, handler);
}

function isStaging(req) {
  return process.env.SITE_ENV === "staging" || req.hostname?.toLowerCase() === "staging.ybestudio.tech";
}

router.use((req, res, next) => {
  if (isStaging(req)) res.set("X-Robots-Tag", "noindex, nofollow");
  next();
});

router.get("/robots.txt", (req, res) => {
  // Crawlers need access to read the noindex response header.
  const sitemap = isStaging(req) ? "" : "Sitemap: https://ybestudio.tech/sitemap.xml\n";
  res.type("text").send("User-agent: *\nAllow: /\n" + sitemap);
});

router.get("/sitemap.xml", (req, res) => {
  const entries = Array.from(pages, path =>
    "  <url><loc>https://ybestudio.tech" + path + "</loc></url>");
  res.type("application/xml").send([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries, '</urlset>'
  ].join("\n"));
});

export function notFound(req, res) {
  res.status(404).set("X-Robots-Tag", "noindex");
  if (!req.accepts("html") || /\.[a-z0-9]+$/i.test(req.path)) {
    return res.type("text").send("Recurso no encontrado");
  }
  res.render("v3/404", {
    title: "Página no encontrada | Yehiibhii Estudio",
    description: "Vuelve al inicio o explora los proyectos de Yehiibhii Estudio.",
    currentPath: null, footerGroups, socialLinks, tools,
  });
}

const renderPage = (view, title, description) => (req, res) => {
  res.render(`v3/${view}`, {
    title: `${title} | Yehiibhii Estudio`,
    description,
    currentPath: req.route.path,
    footerGroups,
    socialLinks,
    tools,
  });
};

page("/", renderPage(
  "index",
  "Diseño, tecnología y evolución digital",
  "Yehiibhii Estudio une estrategia, identidad y tecnología web para impulsar la evolución digital de tu negocio.",
));
page("/about", renderPage(
  "about",
  "Nosotros",
  "Conoce la filosofía de Yehiibhii Estudio y su enfoque humano para la transformación digital.",
));
page("/servicios", renderPage(
  "servicios",
  "Servicios",
  "Diseño gráfico, identidad comercial, diseño y desarrollo web conectados con la experiencia del cliente.",
));
page("/inversion", renderPage(
  "inversion",
  "Inversión orientativa",
  "Conoce rangos orientativos de inversión para diseño web y evolución digital, y solicita una cotización personalizada para identidad visual.",
));
page("/tienda", renderPage(
  "tienda",
  "Portafolio",
  "Explora proyectos creativos, experiencias web y Edgewoonk de Yehiibhii Estudio.",
));
page("/contacto", renderPage(
  "contacto",
  "Contacto",
  "Contacta a Yehiibhii Estudio por WhatsApp, correo o teléfono para conversar sobre tu proyecto.",
));
page("/eventos", renderPage(
  "eventos",
  "Eventos y aprendizaje",
  "Videos, recursos y eventos de Yehiibhii Estudio sobre transformación digital.",
));
page("/ecosistema", renderPage(
  "ecosistema",
  "Ecosistema de herramientas",
  "Conoce el Experience Engine y las herramientas de diagnóstico, estrategia, productividad y experiencia del cliente.",
));
page("/experiencia", (req, res) =>
  res.render("experiencia", { title: "Yehiibhii Estudio | Experiencia visual" })
);
page("/disenoyartes", (req, res) =>
  res.render("disenoyartes", {
    title: "Yehiibhii Estudio | Diseño y Artes Graficas",
  })
);
page("/disenoydev", (req, res) =>
  res.render("disenoydev", {
    title: "Yehiibhii Estudio | Diseño y Desarrollo Web",
  })
);
router.get("/podcast", (req, res) => res.redirect(302, "https://open.spotify.com/show/02JMGEAGGkQVFqkngYb4gE"));
router.get("/src/views/manual", (req, res) => res.redirect(301, "/servicios"));

export default router;
