package tn.devtec.stages.config;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tn.devtec.stages.entity.AgentRH;
import tn.devtec.stages.entity.Candidature;
import tn.devtec.stages.entity.Competence;
import tn.devtec.stages.entity.Compte;
import tn.devtec.stages.entity.ConventionStage;
import tn.devtec.stages.entity.Mentor;
import tn.devtec.stages.entity.NiveauEtudes;
import tn.devtec.stages.entity.ProjetStage;
import tn.devtec.stages.entity.Role;
import tn.devtec.stages.entity.StatutCandidature;
import tn.devtec.stages.entity.Tache;
import tn.devtec.stages.repository.AgentRHRepository;
import tn.devtec.stages.repository.CandidatureRepository;
import tn.devtec.stages.repository.CompetenceRepository;
import tn.devtec.stages.repository.CompteRepository;
import tn.devtec.stages.repository.ConventionStageRepository;
import tn.devtec.stages.repository.MentorRepository;
import tn.devtec.stages.repository.NiveauEtudesRepository;
import tn.devtec.stages.repository.ProjetStageRepository;
import tn.devtec.stages.repository.TacheRepository;

// Inserts the demo data (same as the React app) the FIRST time the app starts
@Component                  // Spring creates this object automatically at startup
@RequiredArgsConstructor    // Lombok: constructor with all the final fields → injection
@Slf4j                      // Lombok: gives a "log" object to write in the console
public class DataInitializer implements CommandLineRunner {

    // ---------- Injected by Spring (never "new") ----------
    private final CompteRepository compteRepository;
    private final AgentRHRepository agentRHRepository;
    private final MentorRepository mentorRepository;
    private final CompetenceRepository competenceRepository;
    private final NiveauEtudesRepository niveauRepository;
    private final ProjetStageRepository projetRepository;
    private final CandidatureRepository candidatureRepository;
    private final ConventionStageRepository conventionRepository;
    private final PasswordEncoder passwordEncoder; // BCrypt (from SecurityConfig)
    private final TacheRepository tacheRepository;

    // Lookup tables to find an object by its name while creating the data
    private final Map<String, Competence> competences = new HashMap<>();
    private final Map<String, NiveauEtudes> niveaux = new HashMap<>();
    // Each task is created ONCE, then reused by every project that needs it
    private final Map<String, Tache> taches = new HashMap<>();

    // @Transactional: everything succeeds or NOTHING is saved (no half-filled database)
    @Override
    @Transactional
    public void run(String... args) {
        // ddl-auto=update KEEPS the data between restarts:
        // if accounts already exist, the data is already there → do nothing (no duplicates)
        if (compteRepository.count() > 0) {
            log.info("Données de démonstration déjà présentes : rien à insérer.");
            return;
        }

        creerReferentiel();
        Map<String, Mentor> mentors = creerComptesEtPersonnes();
        Map<Integer, ProjetStage> projets = creerProjets(mentors);
        creerCandidatures(projets);
        log.info("Données de démonstration insérées.");
    }

    // ---------- 1) Reference data: levels + skills ----------
    private void creerReferentiel() {
        for (String n : List.of("Licence", "Mastère", "Ingénieur")) {
            niveaux.put(n, niveauRepository.save(new NiveauEtudes(n)));
        }
        for (String c : List.of("Développement mobile", "Design UI/UX", "API REST",
                "Python", "Oracle", "Data visualisation", "Java", "Spring Boot", "MySQL")) {
            competences.put(c, competenceRepository.save(new Competence(c)));
        }
    }
    
    // Links tasks to a project, REUSING a task already created (shared list)
    // computeIfAbsent: if the name isn't in the map yet → create + save the task, then store it
    private void taches(ProjetStage p, String... libelles) {
        for (String libelle : libelles) {
            Tache t = taches.computeIfAbsent(libelle, cle -> tacheRepository.save(new Tache(cle)));
            p.ajouterTache(t);
        }
    }

    // ---------- 2) Accounts, RH agents, mentors (comptes.js + mentors.js) ----------
    private Map<String, Mentor> creerComptesEtPersonnes() {
        // ⚠️ Clear passwords for now — hashed with BCrypt in Step 7
        compteRepository.save(new Compte("admin", passwordEncoder.encode("admin123"), Role.ADMIN));

        Compte cTrabelsi = compteRepository.save(new Compte("a.trabelsi", passwordEncoder.encode("rh123"), Role.RH));
        Compte cBelhaj = new Compte("n.belhaj", passwordEncoder.encode("rh456"), Role.RH);
        cBelhaj.setActif(false);                       // disabled account (to test the login)
        cBelhaj = compteRepository.save(cBelhaj);

        agentRHRepository.save(new AgentRH("Amira Trabelsi", cTrabelsi));
        agentRHRepository.save(new AgentRH("Nour Belhaj", cBelhaj));

        // Mentors: the first 3 have an account, Hamza doesn't ("Compte à créer")
        Map<String, Mentor> mentors = new HashMap<>();
        mentors.put("Ahmed Karray", creerMentor("Ahmed Karray", "Développement mobile",
                "a.karray@devtec.tn", "+216 74 000 101", "Route de Tunis, Sfax", "a.karray", "mentor123"));
        mentors.put("Mariem Jlassi", creerMentor("Mariem Jlassi", "Data & BI",
                "m.jlassi@devtec.tn", "+216 74 000 102", "Sakiet Ezzit, Sfax", "m.jlassi", "mentor456"));
        mentors.put("Youssef Ghorbel", creerMentor("Youssef Ghorbel", "Back-end Java",
                "y.ghorbel@devtec.tn", "+216 74 000 103", "Route de Gremda, Sfax", "y.ghorbel", "mentor789"));
        mentors.put("Hamza Masmoudi", creerMentor("Hamza Masmoudi", "DevOps & Cloud",
                "h.masmoudi@devtec.tn", "+216 74 000 104", "Sfax Ville", null, null));
        return mentors;
    }

    // Creates a mentor, with an account if a login is given
    private Mentor creerMentor(String nom, String specialite, String email, String tel,
                               String adresse, String login, String mdp) {
        Mentor m = new Mentor(nom, specialite, email, tel, adresse);
        if (login != null) {
            m.setCompte(compteRepository.save(new Compte(login, passwordEncoder.encode(mdp), Role.MENTOR)));
        }
        return mentorRepository.save(m);
    }

    // ---------- 3) Projects with levels, weighted skills and tasks (projets.js) ----------
    private Map<Integer, ProjetStage> creerProjets(Map<String, Mentor> mentors) {
        Map<Integer, ProjetStage> projets = new HashMap<>();

        ProjetStage p1 = new ProjetStage("Développement d'une application mobile",
                LocalDate.of(2027, 2, 1), LocalDate.of(2027, 4, 30),
                "Créer une application mobile conviviale.\n"
                        + "Implémenter des fonctionnalités clés (connexion sécurisée, notifications).\n"
                        + "Assurer la compatibilité iOS et Android.",
                mentors.get("Ahmed Karray"));
        p1.getNiveaux().add(niveaux.get("Licence"));
        p1.getNiveaux().add(niveaux.get("Ingénieur"));
        p1.ajouterCompetence(competences.get("Développement mobile"), 3);
        p1.ajouterCompetence(competences.get("Design UI/UX"), 2);
        p1.ajouterCompetence(competences.get("API REST"), 1);
        taches(p1, "Créer des maquettes", "Valider le design avec les parties prenantes",
                "Implémenter les écrans principaux", "Configurer l'API pour les données utilisateur",
                "Mettre en place les notifications", "Effectuer des tests unitaires");
        p1.setNombrePlaces(2); p1.setScoreMinimum(50);   // Mobile
        // ONE save → cascade also inserts the tasks and the CompetenceProjet rows
        projets.put(1, projetRepository.save(p1));

        ProjetStage p2 = new ProjetStage("Tableau de bord analytique",
                LocalDate.of(2027, 2, 1), LocalDate.of(2027, 5, 31),
                "Centraliser les indicateurs clés.\nVisualiser les données en temps réel.",
                mentors.get("Mariem Jlassi"));
        p2.getNiveaux().add(niveaux.get("Mastère"));
        p2.getNiveaux().add(niveaux.get("Ingénieur"));
        p2.ajouterCompetence(competences.get("Python"), 3);
        p2.ajouterCompetence(competences.get("Oracle"), 2);
        p2.ajouterCompetence(competences.get("Data visualisation"), 2);
        taches(p2, "Définir les indicateurs", "Écrire les requêtes Oracle", "Créer les graphiques",
                "Effectuer des tests unitaires");
        p2.setNombrePlaces(1); p2.setScoreMinimum(60);   // Tableau de bord
        projets.put(2, projetRepository.save(p2));

        ProjetStage p3 = new ProjetStage("Plateforme de gestion des tickets",
                LocalDate.of(2027, 2, 1), LocalDate.of(2027, 4, 30),
                "Gérer les demandes de support.\nSuivre le traitement des tickets.",
                mentors.get("Youssef Ghorbel"));
        p3.getNiveaux().add(niveaux.get("Licence"));
        p3.getNiveaux().add(niveaux.get("Mastère"));
        p3.ajouterCompetence(competences.get("Java"), 3);
        p3.ajouterCompetence(competences.get("Spring Boot"), 2);
        p3.ajouterCompetence(competences.get("MySQL"), 1);
        taches(p3, "Analyser les besoins", "Concevoir la base MySQL", "Développer l'API Spring Boot",
                "Effectuer des tests unitaires");
        p3.setNombrePlaces(2); p3.setScoreMinimum(70);   // Tickets
        projets.put(3, projetRepository.save(p3));

        ProjetStage p4 = new ProjetStage("Refonte du portail client",
                LocalDate.of(2027, 2, 1), LocalDate.of(2027, 5, 31),
                "Moderniser l'interface du portail.\nAméliorer l'expérience des clients.",
                mentors.get("Ahmed Karray"));
        p4.getNiveaux().add(niveaux.get("Mastère"));
        p4.getNiveaux().add(niveaux.get("Ingénieur"));
        p4.ajouterCompetence(competences.get("Design UI/UX"), 3);
        p4.ajouterCompetence(competences.get("API REST"), 2);
        taches(p4, "Analyser les besoins", "Créer des maquettes",
                "Valider le design avec les parties prenantes");
        p4.setNombrePlaces(1); p4.setScoreMinimum(50);   // Portail
        projets.put(4, projetRepository.save(p4));

        return projets;
    }

    // ---------- 4) Applications — all EN_ATTENTE: the SYSTEM will decide ----------
    // Designed to show every rule of the selection (see the table in A2.2)
    private void creerCandidatures(Map<Integer, ProjetStage> projets) {
        ProjetStage mobile = projets.get(1);
        ProjetStage dashboard = projets.get(2);
        ProjetStage tickets = projets.get(3);
        ProjetStage portail = projets.get(4);

        creerCandidature("Sirine Ben Salah", "sirine.bs@exemple.com", "2026-10-12T09:15", "Ingénieur", mobile,
                "Développement mobile", "Design UI/UX", "API REST");
        // Nadia and Rania: SAME score (83 %) → Nadia applied first → she gets the 2nd place
        creerCandidature("Nadia Gargouri", "nadia.g@exemple.com", "2026-10-14T10:00", "Licence", mobile,
                "Développement mobile", "Design UI/UX");
        creerCandidature("Rania Chaabane", "rania.ch@exemple.com", "2026-10-15T16:40", "Licence", mobile,
                "Développement mobile", "Design UI/UX");
        creerCandidature("Salma Hammami", "salma.h@exemple.com", "2026-10-18T11:20", "Mastère", mobile,
                "Design UI/UX");

        creerCandidature("Mohamed Ali Fakhfakh", "ma.fakhfakh@exemple.com", "2026-10-11T08:50", "Mastère", dashboard,
                "Python", "Oracle", "Data visualisation");
        creerCandidature("Omar Bouzid", "omar.b@exemple.com", "2026-10-20T14:05", "Ingénieur", dashboard,
                "Python");

        creerCandidature("Wassim Elloumi", "w.elloumi@exemple.com", "2026-10-14T09:30", "Licence", tickets,
                "Java", "Spring Boot");
        // Ines: 67 % < 70 % → refused, even though a 2nd place is free
        creerCandidature("Ines Zouari", "ines.z@exemple.com", "2026-10-22T13:10", "Mastère", tickets,
                "Java", "MySQL");

        creerCandidature("Aziz Sellami", "aziz.s@exemple.com", "2026-10-25T17:45", "Mastère", portail,
                "Design UI/UX", "API REST");
    }

    // dateHeure: "2026-10-12T09:15" (ISO format) → LocalDateTime
    private void creerCandidature(String nom, String email, String dateHeure,
                                  String niveau, ProjetStage projet, String... comps) {
        Candidature c = new Candidature(nom, email, LocalDateTime.parse(dateHeure), projet, niveaux.get(niveau));
        for (String libelle : comps) {
            c.getCompetences().add(competences.get(libelle));
        }
        candidatureRepository.save(c); // statut = EN_ATTENTE by default
    }
}