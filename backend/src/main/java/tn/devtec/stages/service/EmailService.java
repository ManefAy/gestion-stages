package tn.devtec.stages.service;

import java.io.UnsupportedEncodingException;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tn.devtec.stages.entity.Candidature;
import tn.devtec.stages.entity.ProjetStage;

// Sends the REAL acceptance emails (case study: "un email d'acceptation est envoyé")
@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    // Configured by Spring Boot from the spring.mail.* properties
    private final JavaMailSender mailSender;

    // The sending Gmail account (from application-local.properties)
    @Value("${spring.mail.username}")
    private String adresseExpediteur;

    @Value("${app.mail.nom-expediteur}")
    private String nomExpediteur;

    // ":" = default value → empty string if the property is missing (= no redirection)
    @Value("${app.mail.redirection-test:}")
    private String redirectionTest;

    // "1 février 2027"
    private static final DateTimeFormatter FORMAT_DATE =
            DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.FRENCH);

    // Sends the acceptance email of ONE candidate. Throws if Gmail refuses (handled by the caller).
    public void envoyerAcceptation(Candidature c) throws MessagingException, UnsupportedEncodingException {
        ProjetStage projet = c.getProjet();

        // ---- Recipient (test redirection in development) ----
        boolean redirige = redirectionTest != null && !redirectionTest.isBlank();
        String destinataire = redirige ? redirectionTest : c.getEmail();
        String sujet = "Votre candidature au stage « " + projet.getTitre() + " » est retenue";
        if (redirige) {
            // Show who would REALLY have received it
            sujet = "[TEST → " + c.getEmail() + "] " + sujet;
        }

        // ---- Build the email ----
        MimeMessage message = mailSender.createMimeMessage();
        // true = multipart (HTML), "UTF-8" = accents displayed correctly
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(adresseExpediteur, nomExpediteur); // must be the authenticated Gmail account
        helper.setTo(destinataire);
        helper.setSubject(sujet);
        helper.setText(contenuHtml(c, projet), true);     // true = the text is HTML

        // ---- Send (throws MailException if Gmail refuses: wrong password, no network...) ----
        mailSender.send(message);
        log.info("Email d'acceptation envoyé à {} (candidat : {})", destinataire, c.getNomCandidate());
    }

    // The HTML body. Emails don't support CSS files → inline styles only.
    private String contenuHtml(Candidature c, ProjetStage projet) {
        // ★ Escape everything that comes from users (names, titles) → no HTML injection
        String nom = HtmlUtils.htmlEscape(c.getNomCandidate());
        String titre = HtmlUtils.htmlEscape(projet.getTitre());
        String mentor = HtmlUtils.htmlEscape(projet.getMentor().getNom());
        String debut = projet.getDateDebut().format(FORMAT_DATE);
        String fin = projet.getDateFin().format(FORMAT_DATE);

        // Text block (Java 15+) + formatted() to insert the values at each %s
        return """
                <div style="font-family: Arial, sans-serif; color: #0C4A6E; max-width: 560px;">
                  <h2 style="color: #0369A1;">Félicitations, %s !</h2>
                  <p>Nous avons le plaisir de vous informer que votre candidature au stage
                     <strong>« %s »</strong> a été <strong>retenue</strong> par DevTec.</p>
                  <table style="border-collapse: collapse; margin: 16px 0;">
                    <tr><td style="padding: 4px 12px 4px 0; color: #475569;">Période</td>
                        <td style="padding: 4px 0;"><strong>du %s au %s</strong></td></tr>
                    <tr><td style="padding: 4px 12px 4px 0; color: #475569;">Mentor</td>
                        <td style="padding: 4px 0;"><strong>%s</strong></td></tr>
                  </table>
                  <p>Votre convention de stage sera signée le <strong>premier jour du stage</strong>,
                     en présence de votre mentor. Merci de vous présenter avec une pièce d'identité.</p>
                  <p>Cordialement,<br>Le service des ressources humaines — DevTec</p>
                </div>
                """.formatted(nom, titre, debut, fin, mentor);
    }
}