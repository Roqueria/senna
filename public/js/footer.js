const footerHTML = `
    <footer id="footer-nosotros" class="bg-dark text-white pt-5 pb-3 mt-5 border-top border-danger border-3">
        <div class="container text-md-start text-center">
            <div class="row text-md-start text-center">

                <div class="col-md-3 col-lg-3 col-xl-3 mx-auto mb-4">
                    <h5 class="text-uppercase fw-bold text-danger mb-4">Sobre Nosotros</h5>
                    <p class="text-white-50 fs-6">
                        Senna Project es el sistema de gestión integral para nuestro kartódromo. Ofrecemos alquiler de unidades y organización de torneos en un ambiente seguro y competitivo.
                    </p>
                    <div class="mt-3 fs-4 d-flex align-items-center">
                        <a href="https://web.whatsapp.com/" class="text-white me-3 text-decoration-none" target="_blank">
                            <img src="../img/whatsapp.png" alt="WhatsApp" width="28" height="28">
                        </a>
                        <a href="https://www.facebook.com/KartodromoFransiscoDeAguirre/?locale=es_LA" class="text-white me-3 text-decoration-none" target="_blank">
                            <img src="../img/facebook.png" alt="Facebook" width="28" height="28">
                        </a>
                        <a href="https://www.instagram.com/kartodromosgodelestero/" class="text-white me-3 text-decoration-none" target="_blank">
                            <img src="../img/ig.png" alt="Instagram" width="28" height="28">
                        </a>
                        <a href="https://mail.google.com/" class="text-white me-3 text-decoration-none" target="_blank">
                            <img src="../img/gmail.png" alt="Correo" width="28" height="28">
                        </a>
                    </div>
                </div>

                <div class="col-md-3 col-lg-3 col-xl-3 mx-auto mb-4">
                    <h5 class="text-uppercase fw-bold text-danger mb-4">Últimas Noticias</h5>
                    <div class="d-flex mb-3">
                        <div class="bg-danger text-white text-center p-2 rounded me-3" style="min-width: 50px;">
                            <span class="d-block fw-bold" style="font-size: 0.8rem;">15</span>
                            <span class="d-block" style="font-size: 0.7rem;">JUN</span>
                        </div>
                        <div>
                            <a href="#" class="text-white text-decoration-none fw-semibold" style="font-size: 0.9rem;">Mantenimiento de Pista</a>
                            <p class="text-white-50 mb-0" style="font-size: 0.8rem;">Comentarios desactivados</p>
                        </div>
                    </div>
                    <div class="d-flex mb-3">
                        <div class="bg-danger text-white text-center p-2 rounded me-3" style="min-width: 50px;">
                            <span class="d-block fw-bold" style="font-size: 0.8rem;">10</span>
                            <span class="d-block" style="font-size: 0.7rem;">JUN</span>
                        </div>
                        <div>
                            <a href="#" class="text-white text-decoration-none fw-semibold" style="font-size: 0.9rem;">Torneo Confirmado</a>
                            <p class="text-white-50 mb-0" style="font-size: 0.8rem;">Comentarios desactivados</p>
                        </div>
                    </div>
                </div>

                <div class="col-md-3 col-lg-3 col-xl-3 mx-auto mb-4">
                    <h5 class="text-uppercase fw-bold text-danger mb-4">Dónde Estamos</h5>
                    <div class="ratio ratio-4x3 rounded overflow-hidden">
                        <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3529.947054700642!2d-64.2447272!3d-27.780605500000004!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x943b521e5025c91f%3A0x5f731c036d9433a4!2sKart%C3%B3dromo%20Francisco%20de%20Aguirre!5e0!3m2!1ses-419!2sar!4v1781538519901!5m2!1ses-419!2sar" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>                    
                    </div>
                </div>

                <div class="col-md-3 col-lg-3 col-xl-3 mx-auto mb-md-0 mb-4">
                    <h5 class="text-uppercase fw-bold text-danger mb-4">Suscribite</h5>
                    <p class="text-white-50 fs-6">Recibí las últimas novedades en tu correo.</p>
                    <form>
                        <div class="input-group mb-3">
                            <input type="email" class="form-control" placeholder="usuario@ejemplo.com" aria-label="Tu Email">
                            <button class="btn btn-danger" type="button">Enviar</button>
                        </div>
                    </form>
                </div>

            </div>
            <hr class="mb-4 border-secondary">
            <div class="row align-items-center">
                <div class="col-md-7 col-lg-8 text-md-start text-center">
                    <div class="text-white-50 mb-md-0 mb-3" style="font-size: 0.85rem;">
                        <span class="mt-2 d-inline-block">© 2026 Senna Project - Sistemas de Información II - UCSE.</span>
                    </div>
                </div>
            </div>
        </div>
    </footer>
`;

// Esta línea busca el contenedor vacío y le inyecta todo el HTML del footer
document.getElementById("contenedor-footer").innerHTML = footerHTML;