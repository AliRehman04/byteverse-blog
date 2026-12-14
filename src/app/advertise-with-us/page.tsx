import type { Metadata } from "next";
import {
  Monitor,
  FileText,
  Handshake,
  Link2,
  Bot,
  AppWindow,
  Code,
  Shield,
  BarChart3,
  Zap,
  Eye,
  Scale,
  Users,
  Heart,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Send,
  Mail,
  Megaphone,
} from "lucide-react";
import { LazyNewsletter } from "@/components/lazy-newsletter";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  publisher: "ByteVerse",
  keywords: [
    "advertise with us",
    "tech blog advertising",
    "sponsored content technology",
    "ByteVerse advertising",
    "developer audience advertising",
    "SaaS advertising",
    "technology blog partnership",
  ],
  title: "Advertise With Us — Reach a Technology-Focused Audience | ByteVerse",
  description:
    "Put your brand in front of developers, tech enthusiasts, and digital professionals. Explore advertising, sponsored content, and partnership opportunities with ByteVerse.",
  openGraph: {
    title:
      "Advertise With Us — Reach a Technology-Focused Audience | ByteVerse",
    description:
      "Put your brand in front of developers, tech enthusiasts, and digital professionals. Explore advertising, sponsored content, and partnership opportunities with ByteVerse.",
    url: `${siteConfig.url}/advertise-with-us`,
    type: "website",
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "Advertise with ByteVerse",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Advertise With Us — Reach a Technology-Focused Audience | ByteVerse",
    description:
      "Put your brand in front of developers, tech enthusiasts, and digital professionals. Explore advertising, sponsored content, and partnership opportunities with ByteVerse.",
    images: [siteConfig.ogImage],
  },
  alternates: {
    canonical: `${siteConfig.url}/advertise-with-us`,
  },
};

const whyAdvertise = [
  {
    icon: Users,
    title: "A Technology-Focused Audience",
    desc: "Reach people interested in programming, AI, software, cybersecurity, productivity, and digital tools.",
    color: "from-violet-500/10 to-purple-500/10",
  },
  {
    icon: FileText,
    title: "Content-Driven Discovery",
    desc: "Our readers visit ByteVerse to find solutions, understand software, learn development techniques, and explore useful resources.",
    color: "from-blue-500/10 to-cyan-500/10",
  },
  {
    icon: BarChart3,
    title: "Multiple Technology Categories",
    desc: "Our coverage spans AI tools, coding, tech guides, software reviews, productivity, and cybersecurity.",
    color: "from-emerald-500/10 to-teal-500/10",
  },
  {
    icon: Zap,
    title: "A Growing Collection of Free Tools",
    desc: "ByteVerse offers browser-based utilities for developers, writers, website owners, and digital professionals.",
    color: "from-amber-500/10 to-orange-500/10",
  },
];

const opportunities = [
  {
    icon: Monitor,
    num: "01",
    title: "Display Advertising",
    desc: "ByteVerse displays advertisements through Google AdSense and other advertising networks. These placements help support the development and maintenance of our free tools and editorial resources.",
    note: "Advertisements served through third-party networks are managed by those networks. ByteVerse does not independently select or endorse every advertisement displayed through them.",
  },
  {
    icon: FileText,
    num: "02",
    title: "Sponsored Content Enquiries",
    desc: "We may consider proposals for clearly identified sponsored content when the subject is relevant to our technology-focused audience and meets our publishing standards.",
    topics: [
      "Software and SaaS solutions",
      "Developer platforms and technical services",
      "AI products and productivity applications",
      "Web development and hosting services",
      "Technology infrastructure and digital tools",
      "Relevant industry developments and educational resources",
    ],
    note: "Sponsored content is not a paid review or a way to purchase a recommendation. We do not accept payment for positive product reviews, sponsored rankings, artificial endorsements, or editorial conclusions.",
  },
  {
    icon: Handshake,
    num: "03",
    title: "Brand & Product Partnerships",
    desc: "We are open to discussing relevant business relationships with companies building products and services for developers, creators, and technology users.",
    topics: [
      "Product information and demonstrations",
      "Access to software for independent evaluation",
      "Technical collaborations",
      "Affiliate and referral partnerships",
      "Relevant campaign proposals",
      "Educational resources and industry initiatives",
    ],
    note: "Any editorial coverage remains subject to independent assessment. Providing free access or other consideration does not guarantee a positive review, recommendation, or publication.",
  },
  {
    icon: Link2,
    num: "04",
    title: "Affiliate Partnerships",
    desc: "ByteVerse participates in affiliate programs, including software referral programs and other relevant partnerships. If a visitor purchases through an eligible affiliate link, ByteVerse may earn a commission without additional cost to the visitor.",
    note: "Affiliate relationships do not guarantee product coverage, positive recommendations, or higher rankings. Editorial opinions remain independent.",
  },
];

const linkPolicyQa = [
  {
    q: "Do we sell backlinks?",
    a: "No. ByteVerse does not sell backlinks, guaranteed dofollow links, or paid link insertions into existing articles.",
  },
  {
    q: "Can I pay to insert my link into an existing article?",
    a: "No. We do not accept payment in exchange for inserting promotional URLs, preferred anchor text, or commercial links into published content.",
  },
  {
    q: "Do we accept sponsored rankings or paid reviews?",
    a: "No. Companies cannot pay to receive positive reviews, higher product rankings, better ratings, or favourable editorial conclusions.",
  },
  {
    q: "Can I propose sponsored content?",
    a: "You may send a proposal for clearly disclosed sponsored content. Every proposal is assessed individually, and acceptance is not guaranteed.",
  },
];

const noGuarantees = [
  "Dofollow backlinks",
  "Specific anchor text",
  "Permanent link placement",
  "A particular search ranking or SEO outcome",
  "Publication or editorial approval",
];

const industries = [
  {
    icon: Bot,
    title: "AI & Automation",
    desc: "AI assistants, automation platforms, AI development tools, and productivity solutions.",
    color: "from-violet-500/10 to-purple-500/10",
  },
  {
    icon: AppWindow,
    title: "Software & SaaS",
    desc: "Business applications, software platforms, collaboration tools, and subscription-based services.",
    color: "from-blue-500/10 to-cyan-500/10",
  },
  {
    icon: Code,
    title: "Developer Technology",
    desc: "Programming tools, APIs, hosting platforms, cloud infrastructure, and development environments.",
    color: "from-emerald-500/10 to-teal-500/10",
  },
  {
    icon: Shield,
    title: "Cybersecurity & Privacy",
    desc: "Security applications, privacy tools, password management, and online protection services.",
    color: "from-red-500/10 to-orange-500/10",
  },
  {
    icon: BarChart3,
    title: "Digital Marketing & SEO",
    desc: "Website optimization tools, analytics platforms, content tools, and marketing technology.",
    color: "from-pink-500/10 to-rose-500/10",
  },
  {
    icon: Zap,
    title: "Productivity & Collaboration",
    desc: "Task management, documentation, workflow automation, and digital organization platforms.",
    color: "from-amber-500/10 to-yellow-500/10",
  },
];

const standards = [
  {
    icon: Eye,
    title: "Transparency",
    desc: "Sponsored material must be clearly identified. Readers should be able to distinguish advertising from independent editorial content.",
  },
  {
    icon: Scale,
    title: "Editorial Independence",
    desc: "Advertisers cannot purchase positive coverage, product ratings, rankings, or editorial recommendations.",
  },
  {
    icon: Users,
    title: "Audience Relevance",
    desc: "We prioritize products and services that are genuinely relevant to technology users, developers, and digital professionals.",
  },
  {
    icon: AlertTriangle,
    title: "Honest Claims",
    desc: "Advertising must not contain misleading claims, fabricated results, deceptive comparisons, or unsupported promises.",
  },
  {
    icon: Heart,
    title: "Reader Trust",
    desc: "We reserve the right to reject advertising proposals that conflict with our content standards, audience interests, or website policies.",
  },
];

const steps = [
  {
    num: "01",
    title: "Contact Our Team",
    desc: "Send an email explaining your company, product, service, and advertising objective.",
  },
  {
    num: "02",
    title: "Share Your Proposal",
    desc: "Include the official website, campaign details, preferred advertising format, target audience, and any relevant requirements.",
  },
  {
    num: "03",
    title: "Editorial & Advertising Review",
    desc: "We evaluate the proposal for relevance, suitability, transparency, and availability.",
  },
  {
    num: "04",
    title: "Discuss the Arrangement",
    desc: "If the opportunity is suitable, we can discuss the applicable format, terms, disclosures, and next steps.",
  },
];

const faqs = [
  {
    q: "Does ByteVerse accept advertising?",
    a: "ByteVerse displays advertisements through Google AdSense and other advertising networks. We also welcome relevant enquiries about potential advertising and business partnerships. Direct advertising availability and terms must be confirmed with our team.",
  },
  {
    q: "Do you accept sponsored articles?",
    a: "We may consider clearly disclosed sponsored-content proposals that meet our standards. However, we do not sell positive reviews, sponsored rankings, or editorial recommendations.",
  },
  {
    q: "Can I purchase a backlink from ByteVerse?",
    a: "No. We do not sell backlinks, guaranteed dofollow links, or paid link insertions.",
  },
  {
    q: "Do you offer contextual link insertion?",
    a: "No. We do not accept payment to add commercial links or preferred anchor text to existing articles.",
  },
  {
    q: "Can I advertise my SaaS or AI product?",
    a: "You can send us your proposal. We consider products and services relevant to our technology-focused audience, subject to availability and our advertising standards.",
  },
  {
    q: "Can I provide a free account or product access?",
    a: "Yes. You may offer product access for independent evaluation. However, receiving access does not guarantee a review, recommendation, positive coverage, or publication.",
  },
  {
    q: "Do you accept affiliate partnerships?",
    a: "Yes. We may consider relevant affiliate programme enquiries. Any accepted relationship must preserve editorial independence and appropriate disclosure.",
  },
  {
    q: "Can advertisers control the content of sponsored material?",
    a: "Commercial arrangements may involve agreed factual information and campaign requirements, but ByteVerse retains editorial oversight. Advertisers cannot purchase editorial conclusions, positive ratings, or recommendations.",
  },
  {
    q: "How much does advertising cost?",
    a: "Advertising terms and pricing depend on the proposed format, availability, and campaign requirements. Contact our team with your proposal to discuss whether an arrangement is possible.",
  },
  {
    q: "How do I get started?",
    a: "Email contact@byteverse.fyi with your company details, official website, campaign objective, and proposed advertising format.",
  },
];

const whoShouldContact = [
  "SaaS Companies & Software Vendors",
  "AI Product Developers",
  "Technology Startups",
  "Developer Tool Providers",
  "Hosting & Infrastructure Companies",
  "Cybersecurity & Privacy Businesses",
  "Digital Marketing Platforms",
  "Affiliate Programme Managers",
  "Advertising Agencies",
  "Brand Representatives",
];

export default function AdvertiseWithUsPage() {
  const advertiseLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Advertise With Us — ByteVerse",
    description:
      "Put your brand in front of developers, tech enthusiasts, and digital professionals. Explore advertising, sponsored content, and partnership opportunities with ByteVerse.",
    url: `${siteConfig.url}/advertise-with-us`,
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(advertiseLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      {/* Hero */}
      <section className="hero-bg relative overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] dark:from-[#0c1631] dark:via-[#162d52] dark:to-[#0c1631] text-white">
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/15 bg-white/5 backdrop-blur-sm text-blue-300 text-xs font-semibold mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              Advertise With Us
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-3">
              Reach a Technology-Focused
              <br />
              <span className="gradient-text">Audience</span>
            </h1>
            <p className="text-slate-300 max-w-xl text-sm sm:text-base leading-relaxed mb-6">
              Put your brand in front of developers, tech enthusiasts, and
              digital professionals. ByteVerse helps people discover useful
              technology, explore AI tools, solve technical problems, and work
              more efficiently with practical developer utilities and technology
              guides.
            </p>
            <a
              href={`mailto:${siteConfig.email}?subject=Advertising%20Enquiry%20-%20ByteVerse`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              <Send size={16} />
              Discuss an Advertising Opportunity
            </a>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-none">
          <svg
            className="relative block w-full h-10 md:h-16"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
          >
            <path
              d="M0,40 C150,100 350,0 600,50 C850,100 1050,10 1200,40 L1200,120 L0,120 Z"
              className="fill-[#f1f5f9] dark:fill-[#141416]"
            />
          </svg>
        </div>
      </section>

      {/* Why Advertise */}
      <section className="section-alt border-b border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              Why ByteVerse
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              Why Advertise{" "}
              <span className="gradient-text">With ByteVerse</span>?
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {whyAdvertise.map((item, i) => (
              <div
                key={item.title}
                className={`animate-fade-in-up stagger-${i + 1} p-5 rounded-2xl border border-border bg-card card-hover`}
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center mb-3`}
                >
                  <item.icon size={20} className="text-primary" />
                </div>
                <h3 className="font-bold text-sm mb-1.5">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Advertising Opportunities */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
            Opportunities
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            Advertising &{" "}
            <span className="gradient-text">Partnership Opportunities</span>
          </h2>
          <p className="text-sm text-muted-foreground mt-3 max-w-lg mx-auto">
            We welcome relevant enquiries from technology companies, SaaS
            businesses, software vendors, and digital service providers.
          </p>
        </div>
        <div className="space-y-5">
          {opportunities.map((opp, i) => (
            <div
              key={opp.num}
              className={`animate-fade-in-up stagger-${i + 1} p-6 rounded-2xl border border-border bg-card`}
            >
              <div className="flex gap-5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center shrink-0">
                  <opp.icon size={22} className="text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold mb-2">
                    {opp.num}. {opp.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                    {opp.desc}
                  </p>
                  {opp.topics && (
                    <div className="mb-3 space-y-1.5">
                      {opp.topics.map((topic) => (
                        <div
                          key={topic}
                          className="flex items-start gap-2 text-sm text-muted-foreground"
                        >
                          <CheckCircle2
                            size={14}
                            className="text-primary shrink-0 mt-0.5"
                          />
                          {topic}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="p-3 rounded-xl bg-muted/50 border border-border">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      <span className="font-semibold text-foreground">
                        Important:
                      </span>{" "}
                      {opp.note}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Link Policy */}
      <section className="section-alt border-y border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              Transparency
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              Sponsored Content &{" "}
              <span className="gradient-text">Link Policy</span>
            </h2>
            <p className="text-sm text-muted-foreground mt-3 max-w-lg mx-auto">
              ByteVerse follows a transparent editorial policy to protect the
              trust of its readers.
            </p>
          </div>

          <div className="space-y-3 mb-8">
            {linkPolicyQa.map((item) => (
              <div
                key={item.q}
                className="p-5 rounded-2xl border border-border bg-card"
              >
                <h3 className="font-bold text-sm mb-1.5">{item.q}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>

          <div className="p-5 rounded-2xl border border-border bg-card">
            <h3 className="font-bold text-sm mb-3">
              How are external links handled?
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed mb-3">
              External links are included when they are relevant, useful, and
              appropriate for readers. Our editorial team retains control over
              link selection, placement, wording, and applicable search-engine
              attributes.
            </p>
            <p className="text-xs font-semibold text-foreground mb-2">
              We do not guarantee:
            </p>
            <div className="space-y-1.5">
              {noGuarantees.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2 text-sm text-muted-foreground"
                >
                  <span className="text-primary mt-0.5">&bull;</span>
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Industries */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
            Industries
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            Industries & Brands{" "}
            <span className="gradient-text">We Work With</span>
          </h2>
          <p className="text-sm text-muted-foreground mt-3 max-w-lg mx-auto">
            All proposals are evaluated for audience relevance, transparency, and
            suitability.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {industries.map((item, i) => (
            <div
              key={item.title}
              className={`animate-fade-in-up stagger-${(i % 6) + 1} p-5 rounded-2xl border border-border bg-card card-hover`}
            >
              <div
                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center mb-3`}
              >
                <item.icon size={20} className="text-primary" />
              </div>
              <h3 className="font-bold text-sm mb-1.5">{item.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Advertising Standards */}
      <section className="section-alt border-y border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              Our Standards
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              Our Advertising{" "}
              <span className="gradient-text">Standards</span>
            </h2>
            <p className="text-sm text-muted-foreground mt-3 max-w-lg mx-auto">
              We want advertising to support ByteVerse without compromising the
              quality of its content.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {standards.map((item, i) => (
              <div
                key={item.title}
                className={`animate-fade-in-up stagger-${(i % 6) + 1} p-5 rounded-2xl border border-border bg-card card-hover`}
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center mb-3">
                  <item.icon size={20} className="text-primary" />
                </div>
                <h3 className="font-bold text-sm mb-1.5">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who Should Contact Us */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
            Get in Touch
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            Who Should <span className="gradient-text">Contact Us</span>?
          </h2>
          <p className="text-sm text-muted-foreground mt-3 max-w-lg mx-auto">
            We encourage enquiries that include clear information about the
            company, product, intended campaign, and target audience.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {whoShouldContact.map((role) => (
            <div
              key={role}
              className="flex items-center gap-2 p-3 rounded-xl border border-border bg-card text-sm"
            >
              <CheckCircle2 size={14} className="text-primary shrink-0" />
              <span className="text-muted-foreground text-xs">{role}</span>
            </div>
          ))}
        </div>
      </section>

      {/* How to Get Started */}
      <section className="section-alt border-y border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              Process
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              How to Discuss an{" "}
              <span className="gradient-text">Advertising Opportunity</span>
            </h2>
          </div>
          <div className="space-y-4">
            {steps.map((step, i) => (
              <div
                key={step.num}
                className={`animate-fade-in-up stagger-${i + 1} flex gap-5 p-5 rounded-2xl border border-border bg-card card-hover`}
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-primary">
                    {step.num}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold mb-1">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-4 text-center">
            Sending an enquiry does not guarantee acceptance, a particular
            placement, or publication.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
            Common Questions
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            Frequently Asked <span className="gradient-text">Questions</span>
          </h2>
        </div>
        <div className="space-y-3">
          {faqs.map((faq) => (
            <div
              key={faq.q}
              className="p-5 rounded-2xl border border-border bg-card"
            >
              <div className="flex items-start gap-3">
                <HelpCircle
                  size={16}
                  className="text-primary shrink-0 mt-0.5"
                />
                <div>
                  <h3 className="font-bold text-sm mb-1.5">{faq.q}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="section-alt border-y border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center p-8 md:p-12 rounded-2xl border border-border bg-card">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center mx-auto mb-5">
              <Megaphone size={26} className="text-primary" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight mb-3">
              Let&apos;s Discuss Your Advertising Proposal
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6 leading-relaxed">
              Have a technology product, software service, or relevant campaign
              you would like to introduce to the ByteVerse audience? Tell us
              about it.
            </p>
            <a
              href={`mailto:${siteConfig.email}?subject=Advertising%20Enquiry%20-%20ByteVerse`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              <Mail size={16} />
              Contact the ByteVerse Team
            </a>
            <p className="text-xs text-muted-foreground mt-4">
              Email: {siteConfig.email}
            </p>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16">
          <LazyNewsletter />
        </div>
      </section>
    </>
  );
}
