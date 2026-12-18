/**
 * Employeurs surveillés à Melbourne.
 *
 * ATTENTION — règle de validation : ne jamais ajouter une cible sur la seule
 * foi d'un code HTTP. L'API SmartRecruiters répond 200 / totalFound:0 pour tout
 * identifiant inexistant, ce qui produit de faux positifs indiscernables d'un
 * employeur réel sans poste ouvert. Chaque identifiant doit être confirmé
 * depuis la page carrières officielle de l'employeur.
 */

import type { WorkdayConfig } from "@/lib/sources/workday";
import type { ElmoConfig } from "@/lib/sources/elmo";
import type { AdzunaConfig } from "@/lib/sources/adzuna";
import type { RugbyAuConfig } from "@/lib/sources/rugby-au";
import { TOO_SENIOR, type Screening } from "@/lib/relevance";

interface WatchTargetBase {
  /** Identifiant interne stable, en kebab-case. */
  id: string;
  employer: string;
  /** "high" : les nouveautés déclenchent une alerte immédiate. */
  priority: "high" | "normal";
  /**
   * "melbourne" : tous les postes de cet employeur sont à Melbourne, le filtre
   * géographique ne s'applique pas — l'AGPC écrit « ... Head Office » dans le
   * champ lieu, un filtre naïf écarterait le poste le plus important.
   * "multi-city" : l'employeur recrute dans plusieurs villes, il faut filtrer.
   * "australia" : aucun filtre de lieu. Réservé à la Coupe du monde de rugby
   * 2027, dont les postes sont répartis entre les villes hôtes (Sydney surtout).
   */
  geo: "melbourne" | "multi-city" | "australia";
  /**
   * Resserrage propre à cette cible, fusionné par-dessus celui du profil.
   *
   * Un employeur surveillé nommément publie tous ses postes. Matthieu ne veut
   * que les stages de l'AGPC et de Tennis Australia : sans cette surcharge, il
   * recevrait aussi leurs postes de coordination confirmés.
   */
  screening?: Partial<Screening>;
}

export interface WorkdayTarget extends WatchTargetBase {
  type: "workday";
  workday: WorkdayConfig;
}

export interface ElmoTarget extends WatchTargetBase {
  type: "elmo";
  elmo: ElmoConfig;
}

export interface AdzunaTarget extends WatchTargetBase {
  type: "adzuna";
  /** Les clés viennent de l'environnement, jamais du dépôt. */
  adzuna: Omit<AdzunaConfig, "appId" | "appKey">;
}

export interface RugbyAuTarget extends WatchTargetBase {
  type: "rugby-au";
  rugbyAu: RugbyAuConfig;
}

export type WatchTarget = WorkdayTarget | ElmoTarget | AdzunaTarget | RugbyAuTarget;

/**
 * Coupe du monde de rugby 2027 (Australie, oct.-nov. 2027).
 *
 * Demandé le 2026-12-17 pour Rémy et Virgile, « impératif ». Deux écarts
 * assumés par rapport au reste de la veille :
 * - aucun filtre de lieu (les postes du comité d'organisation sont surtout à
 *   Sydney) ;
 * - aucun filtre de métier : tout ce qui touche la compétition doit arriver,
 *   la personne trie elle-même.
 * Un seul filtre de séniorité, ajouté le 2026-12-18 à la demande de Rémy
 * (« des postes de directeur, ça sert à rien ») : les postes de direction
 * (Director, Head of, Chief, General Manager, Vice President) sont écartés.
 */
const RWC_SCREENING = { offProfile: [], tooSenior: TOO_SENIOR };

export const RWC_TARGETS: WatchTarget[] = [
  {
    // Source officielle : les postes du LOC sont titrés « (Men's RWC 2027) ».
    id: "rwc2027-rugby-australia",
    employer: "Rugby World Cup 2027 — Rugby Australia (LOC)",
    type: "rugby-au",
    rugbyAu: {
      listUrl: "https://www.rugby.com.au/more/jobs",
      titleMustContain: ["rwc", "world cup"],
    },
    priority: "high",
    geo: "australia",
    screening: RWC_SCREENING,
  },
  {
    // Le reste du marché : agences, stades, fédérations d'État, partenaires.
    // Dans le titre, puis dans le corps (« Rugby World Cup 2027 » y figure
    // souvent sans apparaître dans l'intitulé du poste).
    id: "adzuna-rwc2027",
    employer: "Adzuna (Coupe du monde de rugby 2027)",
    type: "adzuna",
    adzuna: {
      where: "",
      maxDaysOld: 30,
      resultsPerQuery: 30,
      titleQueries: ["rugby world cup", "rwc 2027", "rwc2027", "rwc27", "rwc 27", "world rugby"],
      bodyQueries: ["rugby world cup 2027", "rugby world cup", "RWC 2027"],
    },
    priority: "high",
    geo: "australia",
    screening: RWC_SCREENING,
  },
];

export const WATCHLIST: WatchTarget[] = [
  {
    // Poste visé : le Communications Coordinator de la campagne 2027.
    id: "agpc-head-office",
    employer: "Australian Grand Prix Corporation — Head Office",
    type: "elmo",
    // Validé le 2026-09-12 : 1 offre réelle (job/view/89, clôture 16/09/2026).
    // Contrôle négatif sur un site inventé : HTTP 404.
    elmo: {
      host: "grandprix.elmotalent.com.au",
      site: "AustralianGrandPrixCorporationHeadOffice",
      employer: "Australian Grand Prix Corporation",
    },
    priority: "high",
    geo: "melbourne",
  },
  {
    // Portail distinct du précédent : c'est ici que passeront les postes
    // événementiels de la campagne du Grand Prix, encore non ouverte.
    id: "agpc-events",
    employer: "Australian Grand Prix Corporation — Events",
    type: "elmo",
    // Validé le 2026-09-12 : portail réel, distinct, offre 89 aussi publiée ici.
    elmo: {
      host: "grandprix.elmotalent.com.au",
      site: "AustralianGrandPrixCorporationEvents",
      employer: "Australian Grand Prix Corporation",
    },
    priority: "high",
    geo: "melbourne",
  },
  {
    id: "tennis-australia",
    employer: "Tennis Australia",
    type: "workday",
    // Validé le 2026-09-07 : 19 offres réelles, dont 11 à Melbourne.
    workday: { tenant: "tennis", site: "ta_careers", employer: "Tennis Australia" },
    priority: "high",
    // Recrute à Melbourne, Sydney, Brisbane, Adélaïde, Darwin et Canberra.
    geo: "multi-city",
  },
  {
    // Flux large : couvre ce qu'aucune liste d'employeurs ne peut couvrir.
    // Termes arrêtés avec Rémy le 2026-09-14.
    id: "adzuna-melbourne",
    employer: "Adzuna (flux Melbourne)",
    type: "adzuna",
    adzuna: {
      where: "melbourne",
      maxDaysOld: 7,
      resultsPerQuery: 20,
      titleQueries: [
        "event coordinator",
        "events assistant",
        "event crew",
        "functions coordinator",
        "catering",
        "festival",
        "venue",
        "guest experience",
        "marketing coordinator",
        "production assistant",
        "cinema",
        "event operations",
        "operations coordinator",
        "operations assistant",
        "event manager",
        "event supervisor",
        "event staff",
        "merchandiser",
        "merchandising",
        "cultural",
        "museum",
        "gallery",
        "theatre",
        "exhibition",
      ],
      // Une annonce qui exige un francophone le dit dans le corps du texte.
      bodyQueries: ["french speaking", "german speaking"],
    },
    priority: "normal",
    // Adzuna indexe toute l'Australie : le filtre géographique reste actif.
    geo: "multi-city",
  },
  // Coupe du monde de rugby 2027 : après le flux Melbourne, qui doit rester la
  // première cible Adzuna (les tests et les profils s'y réfèrent).
  ...RWC_TARGETS,
];
