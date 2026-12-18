import { describe, it, expect } from "vitest";
import { parseRugbyAuJobs } from "@/lib/sources/rugby-au";

const cfg = {
  listUrl: "https://www.rugby.com.au/more/jobs",
  titleMustContain: ["rwc", "world cup"],
};

// Forme réelle de la page : le menu précède « Current Vacancies ».
const page = (links: string) =>
  `<nav><a href="/more/jobs-menu">Careers in Rugby (RWC)</a></nav>
   <div>Current Vacancies</div>${links}`;

const link = (href: string, title: string) =>
  `<p><a class="x" href="${href}">${title}</a></p>`;

describe("parseRugbyAuJobs", () => {
  it("garde les postes de la Coupe du monde et écarte ceux des franchises", () => {
    const jobs = parseRugbyAuJobs(
      cfg,
      page(
        link("/more/jobs/venue-workforce-manager-mens-rwc-2027", "Venue Workforce Manager (Men's RWC 2027)") +
          link("/more/jobs/nsw-waratahs-marketing-coordinator", "NSW Waratahs Marketing Coordinator") +
          link("/about/about-us/jobs/rugby-world-cup-projects-manager", "Rugby World Cup Projects Manager")
      )
    );
    expect(jobs.map((j) => j.title)).toEqual([
      "Venue Workforce Manager (Men's RWC 2027)",
      "Rugby World Cup Projects Manager",
    ]);
    expect(jobs[0].url).toBe("https://www.rugby.com.au/more/jobs/venue-workforce-manager-mens-rwc-2027");
    expect(jobs[0].id).toBe("rugby-au:venue-workforce-manager-mens-rwc-2027");
  });

  it("ignore le menu du site, avant « Current Vacancies »", () => {
    expect(parseRugbyAuJobs(cfg, page(""))).toEqual([]);
  });

  it("décode les entités et dédoublonne un lien répété", () => {
    const l = link("/more/jobs/a-b-rwc-2027", "Sales &amp; Ticketing (Men&#x27;s RWC 2027)");
    const jobs = parseRugbyAuJobs(cfg, page(l + l));
    expect(jobs).toHaveLength(1);
    expect(jobs[0].title).toBe("Sales & Ticketing (Men's RWC 2027)");
  });

  it("lève une erreur si la page a changé de forme", () => {
    expect(() => parseRugbyAuJobs(cfg, "<html>autre chose</html>")).toThrow(/Current Vacancies/);
  });
});
