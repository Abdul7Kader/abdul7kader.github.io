// Lebenslauf-Inhalte auf Deutsch (Grundlage für alle Sprachen).
// Bearbeiten am bequemsten über admin.html – die Seite erzeugt diese Datei neu.
// Englische Fassung: data/resume.en.js (fehlende Felder werden von hier übernommen).
window.RESUME = window.RESUME || {};
window.RESUME.de = {
    "name": "Abdul Kader Sabouni",
    "firstName": "Abdul",
    "contactName": "Abdul Kader",
    "title": "Informatikstudent · Softwareentwicklung mit KI-Agenten",
    "cardRole": "Full-Stack-Entwickler · Informatikstudent",
    "cardStatus": "offen für neue Herausforderungen",
    "location": "Dortmund",
    "tagline": "2014 habe ich in Deutschland neu angefangen. Heute entwickle ich Software. Was dazwischen passiert ist, steht in keinem normalen Lebenslauf – raten Sie mit!",
    "availability": "Offen für neue Herausforderungen",
    "summary": "Informatikstudent (B.Sc. Praktische Informatik, FH Dortmund) mit Schwerpunkt Prompt Engineering und agentischer Softwareentwicklung: Im eigenen Unternehmen Entwicklung von Software, unterstützt von KI-Agenten wie Claude Code und OpenAI Codex – von der präzisen Aufgabenbeschreibung bis zur geprüften Auslieferung. Dazu drei Jahre Werkstudent in der Softwareentwicklung bei PSI (Java, SQL). Verfolgt neue KI-Modelle und -Tools laufend und setzt sie direkt in der Praxis ein.",
    "contact": {
        "email": "",
        "phone": "",
        "linkedin": "",
        "github": "https://github.com/Abdul7Kader",
        "form": ""
    },
    "intro": "Willkommen in meiner Welt! Laufen Sie mit WASD/Pfeiltasten oder per Klick. Jedes Gebäude ist eine Station meines Lebenslaufs.",
    "strengths": [
        {
            "icon": "cpu",
            "title": "Eigenes Unternehmen",
            "text": "Von der Idee bis zum Betrieb – KI-Agenten als Werkzeug, Qualität durch Review und Tests."
        },
        {
            "icon": "code",
            "title": "Praxis seit 2023",
            "text": "Werkstudent bei PSI: Java, SQL und ein Lagerverwaltungssystem für Logistik-Kunden."
        },
        {
            "icon": "users",
            "title": "Kommunikation & Kundenfokus",
            "text": "Kundenservice und Vertrieb für Telekom und Samsung, Kundentermine bei PSI."
        },
        {
            "icon": "trending",
            "title": "Steile Lernkurve",
            "text": "Neustart 2014 – heute Deutsch auf C2-Niveau, Abitur und Informatikstudium."
        }
    ],
    "aiSkills": [
        {
            "name": "Prompt Engineering",
            "text": "Strukturierte Prompts (Rolle, Kontext, Beispiele, Ausgabeformat), Few-Shot-Prompting, Zerlegung komplexer Aufgaben, iterative Optimierung"
        },
        {
            "name": "Agentic Coding",
            "text": "Claude Code, OpenAI Codex: Planung, Umsetzung, Refactoring und Debugging – immer mit Human in the Loop"
        },
        {
            "name": "KI-Modelle",
            "text": "Claude (Anthropic), GPT/ChatGPT (OpenAI)"
        }
    ],
    "facts": [
        "Fragen Sie sich, wie Abdul sein Abitur gemacht hat? Kleiner Tipp: Tagsüber hatte er keine Zeit.",
        "Neue KI-Modelle testet Abdul gern sofort – und prüft kritisch, was sie wirklich können.",
        "Arabisch, Deutsch, Englisch, Französisch – Abdul wechselt locker zwischen vier Sprachen.",
        "Viele Kundengespräche am Telefon haben Abdul gelehrt, auch unter Druck freundlich zu bleiben.",
        "Schon gesehen? In der Projekt-Baustelle kann man durch ein ganzes Viertel laufen.",
        "Raten Sie mal, wie viele Länder Abdul schon kennt. Ich lag viel zu niedrig!"
    ],
    "stations": {
        "arrival": {
            "title": "Ankunft & Reisen",
            "era": "seit 10.2014",
            "badge": "Weltoffen",
            "story": "Mein Neuanfang in Deutschland war die größte Reise meines Lebens. Seitdem entdecke ich gern neue Länder – andere Kulturen machen mich offen, neugierig und anpassungsfähig.",
            "ask": {
                "question": "Wie viele Länder kenne ich inzwischen?",
                "options": [
                    "8",
                    "14",
                    "{countries}"
                ],
                "right": 2,
                "reveal": "Von Algerien bis Schweden. Jede Reise beginnt damit, sich auf Unbekanntes einzulassen."
            },
            "value": "Neue Umgebung, neue Menschen, neue Regeln: Damit komme ich schnell zurecht.",
            "teaser": "Wo mein Weg in Deutschland begann."
        },
        "school": {
            "title": "Bildungsweg",
            "era": "2015 – heute",
            "badge": "Wissensdurst",
            "story": "Sprache war mein erster Schlüssel – danach kam Schritt für Schritt alles andere, bis zum Informatikstudium.",
            "ask": {
                "question": "Wie habe ich mein Abitur gemacht?",
                "options": [
                    "Im Fernstudium",
                    "Abends, neben der Arbeit",
                    "In einem Auslandsjahr"
                ],
                "right": 1,
                "reveal": "Tagsüber habe ich gearbeitet, abends ging es ins Westfalen-Kolleg."
            },
            "value": "Ich bleibe dran, auch wenn der Tag schon lang war.",
            "teaser": "Wie aus einem Sprachkurs ein Informatikstudium wurde."
        },
        "career": {
            "title": "Business-Viertel",
            "era": "2017 – heute",
            "badge": "Kundenfokus",
            "story": "Ich übersetze Kundenwünsche in Lösungen: Im Kundenservice habe ich gelernt, genau hinzuhören – heute stimme ich Anforderungen direkt mit Kunden ab.",
            "ask": {
                "question": "Wie viel KI steckt in meiner Arbeit bei PSI?",
                "options": [
                    "Fast alles",
                    "Etwa die Hälfte",
                    "Gar keine"
                ],
                "right": 2,
                "reveal": "Dort entwickle ich klassisch mit Java und SQL. Mit KI-Agenten arbeite ich im eigenen Unternehmen. Ich kann beides."
            },
            "value": "Ich verstehe, was Kunden brauchen – und kann es auch bauen.",
            "teaser": "Warum ich mit und ohne KI entwickle."
        },
        "lab": {
            "title": "Tech-Lab",
            "era": "Werkzeuge & GitHub",
            "badge": "Problemlöser",
            "story": "Mein Werkzeugkasten: Sprachen, Datenbanken, Tools und KI-Agenten – für jedes Problem das passende Werkzeug. Auf dem Dach leuchtet live, woran ich gerade auf GitHub arbeite.",
            "ask": {
                "question": "Welche Programmiersprache beherrsche ich am besten?",
                "options": [
                    "JavaScript",
                    "Java",
                    "C++"
                ],
                "right": 1,
                "reveal": "Zusammen mit SQL ist sie mein stärkstes Werkzeug. Für Weboberflächen nehme ich React und Node.js."
            },
            "value": "Ich nutze KI dort, wo sie hilft, und prüfe jedes Ergebnis selbst.",
            "teaser": "Welche Programmiersprache mir am meisten liegt."
        },
        "projects": {
            "title": "Projekt-Baustelle",
            "era": "eigene Projekte",
            "badge": "Macher",
            "story": "Was ich anfange, baue ich fertig. In meinem Projekt-Viertel sehen Sie, was schon steht und was gerade wächst.",
            "ask": {
                "question": "Welches meiner Projekte nutzen schon echte Kunden?",
                "options": [
                    "Eine App für Fußballfans",
                    "Eine Software für den Werkzeugverleih",
                    "Eine Fahrschul-App"
                ],
                "right": 1,
                "reveal": "Abstimmung mit dem Kunden, Aufwandsschätzung und Angebot gehörten genauso dazu wie der Code."
            },
            "value": "Ich bringe Ideen bis zum Kunden.",
            "teaser": "Welches Projekt schon echte Kunden hat."
        },
        "lake": {
            "title": "Freizeit & Ehrenamt",
            "era": "Freizeit",
            "badge": "Engagement",
            "story": "Abschalten kann ich am besten im Wasser und im Fitnessstudio. Und ich gebe gern etwas zurück – an die Stadt, die mich so gut aufgenommen hat.",
            "ask": {
                "question": "Wo mache ich mit meinem Studentenverein Musik?",
                "options": [
                    "Auf Campuspartys",
                    "In der Fußgängerzone",
                    "In einer Kinderklinik"
                ],
                "right": 2,
                "reveal": "Für die Kinder ist es eine kleine Pause vom Krankenhausalltag."
            },
            "value": "Wenn jemand Hilfe braucht, packe ich mit an.",
            "teaser": "Was ich mache, wenn der Laptop zu ist."
        },
        "finale": {
            "title": "Ihr Unternehmen",
            "era": "Nächstes Kapitel",
            "story": "Danke, dass Sie sich die Zeit für meinen Weg genommen haben. Das nächste Kapitel würde ich gern mit Ihrem Team schreiben.",
            "teaser": "Das Kapitel, das noch nicht geschrieben ist.",
            "questions": [
                "Wie setzen Sie KI-Agenten ein, ohne dass die Qualität leidet?",
                "Was hat Sie der Neustart 2014 gelehrt?",
                "Was nehmen Sie aus dem Kundenservice in die Softwareentwicklung mit?",
                "Ab wann und in welchem Umfang könnten Sie bei uns einsteigen?"
            ]
        }
    },
    "hobbies": [
        "Entwicklung von KI-Tools",
        "Fitness",
        "Schwimmen",
        "Stand-up-Paddling",
        "Reisen"
    ],
    "volunteer": [
        {
            "date": "seit 2024",
            "title": "Studentenverein KUMULI",
            "role": "Mitglied",
            "icon": "music",
            "text": "Ich besuche mit dem Verein Kinder in der Kinderklinik des Klinikums Dortmund und mache Musik mit ihnen – ein bisschen Normalität und gute Laune im Klinikalltag."
        },
        {
            "date": "mehrjährig",
            "title": "Sprachcafé / Begegnungscafé",
            "role": "Kasse & Orga-Team",
            "icon": "coffee",
            "text": "Im Begegnungscafé für Geflüchtete und Einheimische war ich mehrere Jahre für Kasse und Finanzen verantwortlich und habe im Orga-Team Treffen geplant und organisiert."
        },
        {
            "date": "mehrjährig",
            "title": "Deutschkurse in Kirchengemeinden",
            "role": "Kursleiter",
            "icon": "book",
            "text": "In verschiedenen Kirchengemeinden habe ich Deutschkurse für Geflüchtete gegeben – die Sprache, die mir selbst den Neustart ermöglicht hat, gebe ich gern weiter."
        },
        {
            "date": "mehrjährig",
            "title": "Deutschunterricht bei der Caritas",
            "role": "Ehemalige Unterkunft am Ostpark",
            "icon": "school",
            "text": "In der früheren Flüchtlingsunterkunft am Ostpark habe ich mit der Caritas Deutschunterricht für die Bewohnerinnen und Bewohner gegeben."
        },
        {
            "date": "mehrjährig",
            "title": "Seniorencafé im Bruder-Jordan-Haus",
            "role": "Helfer",
            "icon": "heart",
            "text": "Im Seniorencafé verbringe ich Zeit mit älteren Menschen – zuhören, erzählen, Kaffee ausschenken."
        },
        {
            "date": "Winter",
            "title": "Caritas „Warm durch die Nacht“",
            "role": "Helfer",
            "icon": "moon",
            "text": "Bei „Warm durch die Nacht“ habe ich die Caritas bei der Versorgung wohnungsloser Menschen in kalten Nächten unterstützt."
        }
    ],
    "extras": [
        {
            "name": "Führerschein",
            "text": "Klasse B"
        }
    ],
    "education": [
        {
            "date": "09.2021 - Aktuell",
            "title": "Bachelor of Science Praktische Informatik",
            "detail": "Fachhochschule Dortmund · voraussichtlicher Abschluss: 08/2027",
            "bullets": [
                "Schwerpunkte: Programmierung, Softwaretechnik, Algorithmen und Datenstrukturen, Datenbanken, Betriebssysteme, Rechnernetze, Informationssicherheit.",
                "Projektarbeiten: IT-Service-Management mit BMC Helix ITSM (Incidents, Service und Change Requests); Scrum-basierte Website für Kinderaktivitäten der Stadt Herne; eigenständige Java-Verwaltungsanwendung."
            ]
        },
        {
            "date": "08.2016 - 12.2019",
            "title": "Allgemeine Hochschulreife",
            "detail": "Westfalen-Kolleg Dortmund"
        },
        {
            "date": "03.2015 - 04.2016",
            "title": "Integrations- und Sprachkurse bis B1",
            "detail": "VHS Marburg-Biedenkopf · Auslandsgesellschaft Dortmund"
        }
    ],
    "travels": [
        {
            "date": "Heimat",
            "country": "Syrien & Deutschland"
        },
        {
            "date": "10.2014",
            "country": "Einreise nach Deutschland"
        },
        {
            "date": "Besucht",
            "country": "Spanien, Griechenland, Italien, Algerien, Marokko, Kroatien"
        },
        {
            "date": "Besucht",
            "country": "Dänemark, Belgien, Holland, Österreich, Schweiz, Luxemburg, Liechtenstein"
        },
        {
            "date": "Besucht",
            "country": "Polen, Schweden, Tschechien, Ungarn, Türkei, Libanon"
        }
    ],
    "skills": [
        {
            "name": "Programmierung",
            "level": "Java, C, C++, JavaScript, R",
            "note": "Java sehr gut · C, C++, JavaScript gut · R Grundkenntnisse"
        },
        {
            "name": "Datenbanken",
            "level": "SQL, Microsoft SQL Server, SQLite",
            "note": "SQL, Microsoft SQL Server sehr gut · SQLite gut"
        },
        {
            "name": "Web",
            "level": "HTML, CSS, React, Node.js, Express.js",
            "note": "gut"
        },
        {
            "name": "Tools",
            "level": "Git, GitLab, GitHub, Jira",
            "note": "sehr gut"
        },
        {
            "name": "Betriebssysteme",
            "level": "Windows, Linux",
            "note": "Windows sehr gut · Linux gut"
        },
        {
            "name": "ITSM",
            "level": "BMC Helix ITSM, ITIL",
            "note": "BMC Helix ITSM gut · ITIL Grundkenntnisse"
        }
    ],
    "languages": [
        {
            "name": "Deutsch",
            "level": "C2 – höchste Stufe des GER"
        },
        {
            "name": "Arabisch",
            "level": "Muttersprache"
        },
        {
            "name": "Englisch",
            "level": "gute Kenntnisse (B2)"
        },
        {
            "name": "Französisch",
            "level": "Grundkenntnisse (A2)"
        }
    ],
    "experience": [
        {
            "date": "2026 - Aktuell",
            "role": "Mitgründer eines eigenen Unternehmens – Softwareentwicklung",
            "company": "Eigenes Unternehmen, Dortmund (nebenberuflich)",
            "bullets": [
                "Konzeption und Entwicklung eigener Softwarelösungen – von der Anforderung über Prompt Engineering, UI/UX-Design und Programmentwicklung bis zu Qualitätssicherung, Deployment und Support; KI-Agenten (Claude Code, OpenAI Codex) unterstützen dabei.",
                "Schrittweise Optimierung von Prompts und Projektanweisungen, damit die KI-Agenten verlässlich und nachvollziehbar unterstützen.",
                "Qualitätssicherung vor jeder Auslieferung: Code-Reviews und Tests auf Korrektheit, Wartbarkeit und Sicherheit.",
                "Kundenprojekt Werkzeugverleih-Software: React, Node.js, Express.js, SQLite; inklusive Kundenabstimmung, Aufwandsschätzung und Angebot."
            ]
        },
        {
            "date": "11.2023 - Aktuell",
            "role": "Werkstudent Softwareentwicklung",
            "company": "PSI SE, Dortmund",
            "primary": true,
            "bullets": [
                "Wartung und kundenspezifische Weiterentwicklung des PSI Logistics Warehouse Management Systems (WMS) auf Basis von Jira-Tickets.",
                "Umsetzung funktionaler Erweiterungen: Benutzeroberflächen, Geschäftslogik in Java und SQL-Abfragen auf Microsoft SQL Server.",
                "Konfiguration und serverseitige Anbindung von Schnittstellen; automatisierte und manuelle Tests; Versionsverwaltung mit GitLab.",
                "Teilnahme an Kundenterminen zur Aufnahme und Abstimmung fachlicher Anforderungen."
            ],
            "badge": "100 % ohne KI-Werkzeuge"
        },
        {
            "date": "01.2021 - 12.2021",
            "role": "Kundenservice und Vertrieb – Telekom-Auftrag (Vollzeit)",
            "company": "Amevida, Dortmund",
            "bullets": [
                "Beratung von Telekom-Kunden zu Tarifen, Verträgen und Produkten."
            ]
        },
        {
            "date": "01.2020 - 12.2020",
            "role": "Kundenservice und technische Beratung – Samsung-Auftrag",
            "company": "TELUS Digital, Dortmund",
            "bullets": [
                "Technische Beratung und Support zu Samsung-Geräten.",
                "Strukturierte Fehleranalyse: Ermittlung der Fehlerursache und Erarbeitung passender Lösungen."
            ]
        },
        {
            "date": "05.2017 - 04.2019",
            "role": "Mitarbeit Reisekostenabrechnung",
            "company": "adesso SE, Dortmund",
            "bullets": [
                "Operative Bearbeitung und Begleitung der Prozesse zur Reisekostenerstattung."
            ]
        }
    ],
    "projects": [
        {
            "title": "Werkzeugverleih-Software",
            "tag": "Kundenprojekt",
            "tech": "React, Node.js, Express.js, SQLite",
            "detail": "Software für einen Werkzeugverleih – live im Einsatz, mit echten Kundinnen und Kunden. Wird laufend erweitert.",
            "progress": 100,
            "stage": "Fertig · erweiterbar",
            "building": "shop",
            "link": ""
        },
        {
            "title": "KI-Videos auf Social Media",
            "tag": "Eigene Kanäle",
            "tech": "KI-Videogenerierung",
            "detail": "Eigene Social-Media-Kanäle mit KI-generierten Videos.",
            "progress": 95,
            "building": "studio",
            "link": ""
        },
        {
            "title": "Rustfall (Arbeitstitel)",
            "tag": "Handyspiel",
            "tech": "",
            "detail": "Postapokalyptisches Handyspiel. Der endgültige Name folgt.",
            "progress": 70,
            "building": "refinery",
            "link": ""
        },
        {
            "title": "Ultranisator",
            "tag": "App",
            "tech": "",
            "detail": "App für Fußballfans: Planung und Verwaltung von Fan-Strukturen.",
            "progress": 50,
            "building": "stadium",
            "link": ""
        },
        {
            "title": "Rest-IQ",
            "tag": "Plattform",
            "tech": "",
            "detail": "Plattform, mit der Restaurants kostenlos eigene Webseiten bauen.",
            "progress": 20,
            "building": "restaurant",
            "link": ""
        },
        {
            "title": "Drive Pluz",
            "tag": "Software",
            "tech": "",
            "detail": "Fahrschulverwaltung inklusive Fahrschüler-App.",
            "progress": 5,
            "stage": "Fundament",
            "building": "drivingschool",
            "link": ""
        }
    ],
    "links": [
        {
            "title": "Interaktiver Lebenslauf",
            "note": "Mein Weg in sieben Kapiteln",
            "url": "../",
            "icon": "globe"
        },
        {
            "title": "GitHub",
            "note": "Code und tägliche Aktivität",
            "url": "https://github.com/Abdul7Kader",
            "icon": "github"
        },
        {
            "title": "KI-Videos",
            "note": "Videos, die ich mit KI erstelle",
            "url": "",
            "icon": "play"
        },
        {
            "title": "LinkedIn",
            "note": "Beruflicher Werdegang",
            "url": "",
            "icon": "linkedin"
        },
        {
            "title": "Kontakt",
            "note": "Schreiben Sie mir über das Formular",
            "url": "../#kontakt",
            "icon": "send"
        }
    ],
    "traits": [
        "Teamgeist",
        "Zuverlässigkeit",
        "Lernbereitschaft",
        "Kundenorientierung",
        "Ausdauer",
        "Verantwortung",
        "Neugier",
        "Eigeninitiative"
    ],
    "profileImage": "assets/img/profilbild.jpg",
    "congratsImage": "assets/img/jubelbild.jpg",
    "finaleImage": "assets/img/jubelbild-nah.jpg"
};
