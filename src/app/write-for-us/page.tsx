import type { Metadata } from "next";
import {
  Code,
  Bot,
  Wrench,
  BarChart3,
  BookOpen,
  Search,
  Shield,
  Zap,
  FileText,
  CheckCircle2,
  Send,
  Users,
  HelpCircle,
  Mail,
  PenTool,
} from "lucide-react";
import { LazyNewsletter } from "@/components/lazy-newsletter";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  publisher: "ByteVerse",
  keywords: [
    "write for us",
    "guest post",
    "tech blog contributor",
    "submit article",
    "ByteVerse guest post",
    "write for tech blog",
    "technology guest posting",
    "developer blog contributor",
  ],
  title: "Write for Us — Share Your Tech Knowledge | ByteVerse",
  description:
    "Contribute to ByteVerse. We accept original coding tutorials, AI tool guides, software reviews, troubleshooting articles, and practical technology content from experienced writers.",
  openGraph: {
    title: "Write for Us — Share Your Tech Knowledge | ByteVerse",
    description:
      "Contribute to ByteVerse. We accept original coding tutorials, AI tool guides, software reviews, troubleshooting articles, and practical technology content from experienced writers.",
    url: `${siteConfig.url}/write-for-us`,
    type: "website",
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "Write for ByteVerse",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Write for Us — Share Your Tech Knowledge | ByteVerse",
    description:
      "Contribute to ByteVerse. We accept original coding tutorials, AI tool guides, software reviews, troubleshooting articles, and practical technology content from experienced writers.",
    images: [siteConfig.ogImage],
  },
  alternates: {
    canonical: `${siteConfig.url}/write-for-us`,
  },
};

const topics = [
  {
    icon: Code,
    title: "Programming & Web Development",
    desc: "JavaScript, TypeScript, Python, React, Next.js, APIs, debugging, and real-world project walkthroughs.",
    color: "from-blue-500/10 to-cyan-500/10",
  },
  {
    icon: Bot,
    title: "Artificial Intelligence & AI Tools",
    desc: "AI tool reviews, ChatGPT, Claude, Gemini, prompt engineering, AI automation, and practical use cases.",
    color: "from-violet-500/10 to-purple-500/10",
  },
  {
    icon: Wrench,
    title: "Developer Tools & Resources",
    desc: "JSON, CSV, API testing, regex, encoding tools, browser-based environments, and open-source resources.",
    color: "from-emerald-500/10 to-teal-500/10",
  },
  {
    icon: BarChart3,
    title: "Software Reviews & Comparisons",
    desc: "Honest software comparisons, feature analysis, pricing breakdowns, and choosing the right tool.",
    color: "from-amber-500/10 to-orange-500/10",
  },
  {
    icon: BookOpen,
    title: "Technology Guides & Troubleshooting",
    desc: "Programming error fixes, hosting setup, server configuration, and step-by-step problem-solving.",
    color: "from-pink-500/10 to-rose-500/10",
  },
  {
    icon: Search,
    title: "SEO & Website Optimization",
    desc: "Technical SEO, structured data, Core Web Vitals, crawling, indexing, and SEO workflows.",
    color: "from-sky-500/10 to-indigo-500/10",
  },
  {
    icon: Shield,
    title: "Cybersecurity & Online Privacy",
    desc: "Password security, web app security, data protection, common vulnerabilities, and safe browsing.",
    color: "from-red-500/10 to-orange-500/10",
  },
  {
    icon: Zap,
    title: "Productivity & Tech Workflows",
    desc: "Developer productivity, Notion, Obsidian, task management, automation, and browser extensions.",
    color: "from-yellow-500/10 to-amber-500/10",
  },
];

const qualities = [
  {
    title: "Original & Unique",
    desc: "Written specifically for ByteVerse. No copied, spun, or previously published content.",
  },
  {
    title: "Practical Value",
    desc: "Readers can apply what they learn. Include examples, code snippets, screenshots, or recommendations.",
  },
  {
    title: "Technically Accurate",
    desc: "Code examples must work. Claims must be supported by documentation or demonstrable evidence.",
  },
  {
    title: "Clear Writing",
    desc: "Straightforward English, descriptive headings, short paragraphs, and logical flow.",
  },
  {
    title: "Real Expertise",
    desc: "Demonstrate genuine knowledge. Share experience, testing methods, limitations, and lessons learned.",
  },
  {
    title: "Well Structured",
    desc: "Clear introduction, meaningful H2/H3 headings, relevant examples, and a useful conclusion.",
  },
];

const guidelines = [
  { label: "Article length", value: "1,200–2,500 words" },
  { label: "Language", value: "English" },
  { label: "Originality", value: "100% original content" },
  { label: "Formatting", value: "Markdown or Google Docs" },
  { label: "Headings", value: "Clear H2 and H3 structure" },
  { label: "Links", value: "Relevant and verifiable" },
  { label: "Images", value: "Original or properly licensed" },
  { label: "Code", value: "Formatted, functional, explained" },
  { label: "Sources", value: "Reliable documentation" },
  { label: "Author bio", value: "Short professional intro" },
];

const steps = [
  {
    num: "01",
    title: "Choose a Topic",
    desc: "Pick a topic that fits our categories and offers something our existing content doesn’t cover.",
  },
  {
    num: "02",
    title: "Send Your Proposal",
    desc: "Email us your proposed title, a short description, an outline, your background, and links to previous work.",
  },
  {
    num: "03",
    title: "Editorial Review",
    desc: "We evaluate relevance, originality, and usefulness. If it’s a fit, we’ll invite you to submit the full article.",
  },
  {
    num: "04",
    title: "Article Review",
    desc: "Submitted articles are reviewed for accuracy, structure, readability, and technical quality. We may request revisions.",
  },
  {
    num: "05",
    title: "Publication",
    desc: "Approved articles are edited and published on ByteVerse. Timing and attribution are discussed during the process.",
  },
];

const faqs = [
  {
    q: "Can I write for ByteVerse?",
    a: "Yes. We welcome original, high-quality submissions from developers, technology professionals, researchers, and experienced contributors whose knowledge fits our editorial categories.",
  },
  {
    q: "Is there a fee to submit an article?",
    a: "No. We review editorial proposals based on their relevance and quality. We do not sell publication opportunities or paid backlink placements.",
  },
  {
    q: "Can I include a link to my website?",
    a: "You may disclose relevant links in your submission. However, inclusion in a published article is not guaranteed. All external links are reviewed for usefulness and relevance.",
  },
  {
    q: "Do you accept AI-written articles?",
    a: "We consider AI-assisted submissions when they contain meaningful human expertise, original value, and verified information. Generic or unverified AI content is not accepted.",
  },
  {
    q: "Can I submit a previously published article?",
    a: "We prioritize original content written specifically for ByteVerse. Please disclose any previous publication and obtain the necessary permissions before proposing republished material.",
  },
  {
    q: "How long should my article be?",
    a: "Most articles should be around 1,200–2,500 words, depending on the topic. A focused, complete article is better than one padded to meet a word count.",
  },
  {
    q: "Will my article be published automatically?",
    a: "No. Every submission goes through editorial review. We reserve the right to accept, request revisions, or decline a submission.",
  },
  {
    q: "Can I submit software reviews?",
    a: "Yes, provided the article offers independent analysis, accurate information, and a balanced discussion of strengths and limitations. We do not accept paid positive reviews.",
  },
  {
    q: "How long does the review process take?",
    a: "Review times depend on submission volume and editorial availability. We will contact contributors if we decide to move forward with a proposal.",
  },
  {
    q: "Will I receive an author bio?",
    a: "Author attribution and bio arrangements can be discussed for accepted contributions. Any published author information must be accurate and relevant.",
  },
];

export default function WriteForUsPage() {
  const writeForUsLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Write for Us — ByteVerse",
    description:
      "Contribute to ByteVerse. Submit original coding tutorials, AI tool guides, software reviews, and practical technology content.",
    url: `${siteConfig.url}/write-for-us`,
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(writeForUsLd) }}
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
              Write for Us
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-3">
              Share Your Tech Knowledge
              <br />
              <span className="gradient-text">with ByteVerse</span>
            </h1>
            <p className="text-slate-300 max-w-xl text-sm sm:text-base leading-relaxed mb-6">
              Have something genuinely useful to teach? We publish coding
              tutorials, AI tool guides, developer resources, software
              comparisons, troubleshooting articles, and practical technology
              insights from experienced contributors.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={`mailto:${siteConfig.email}?subject=Write%20for%20Us%20-%20Article%20Proposal`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors"
              >
                <Send size={16} />
                Submit Your Article Idea
              </a>
              <a
                href="/blog"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/20 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                Explore Our Guides
              </a>
            </div>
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

      {/* About ByteVerse */}
      <section className="section-alt border-b border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              About Us
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              About <span className="gradient-text">ByteVerse</span>
            </h2>
          </div>
          <div className="p-6 md:p-8 rounded-2xl border border-border bg-card">
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              ByteVerse is an independent technology publication and online
              toolkit built for developers, students, creators, and people who
              want to get more done with technology. We believe technology
              content should be practical, accurate, and easy to understand.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Our platform brings together free browser-based tools and detailed
              guides that help readers solve real problems, explore useful
              software, improve their workflows, and develop technical skills. We
              don&apos;t publish content simply to fill pages &mdash; every
              contribution should provide a clear benefit to the reader.
            </p>
          </div>
        </div>
      </section>

      {/* Topics We Accept */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
            Content Categories
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            Topics We <span className="gradient-text">Accept</span>
          </h2>
          <p className="text-sm text-muted-foreground mt-3 max-w-lg mx-auto">
            We welcome original, informative articles across the following
            categories.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {topics.map((topic, i) => (
            <div
              key={topic.title}
              className={`animate-fade-in-up stagger-${(i % 6) + 1} p-5 rounded-2xl border border-border bg-card card-hover`}
            >
              <div
                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${topic.color} flex items-center justify-center mb-3`}
              >
                <topic.icon size={20} className="text-primary" />
              </div>
              <h3 className="font-bold text-sm mb-1.5">{topic.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {topic.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* What Makes a Good Article */}
      <section className="section-alt border-y border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              Quality Standards
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              What Makes a Good{" "}
              <span className="gradient-text">ByteVerse Article</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {qualities.map((item, i) => (
              <div
                key={item.title}
                className={`animate-fade-in-up stagger-${(i % 6) + 1} p-5 rounded-2xl border border-border bg-card card-hover`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 size={16} className="text-primary shrink-0" />
                  <h3 className="font-bold text-sm">{item.title}</h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Submission Guidelines Table */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
            Requirements
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            Submission <span className="gradient-text">Guidelines</span>
          </h2>
        </div>
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-5 py-3 text-left font-semibold">
                    Requirement
                  </th>
                  <th className="px-5 py-3 text-left font-semibold">
                    Guideline
                  </th>
                </tr>
              </thead>
              <tbody>
                {guidelines.map((row) => (
                  <tr key={row.label} className="border-b border-border last:border-0">
                    <td className="px-5 py-3 font-medium">{row.label}</td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-4 text-center">
          Article length is a guideline, not a reason to add unnecessary
          paragraphs. We value completeness and usefulness over word count.
        </p>
      </section>

      {/* AI-Assisted Content Policy */}
      <section className="section-alt border-y border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              AI Policy
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              AI-Assisted{" "}
              <span className="gradient-text">Content Policy</span>
            </h2>
          </div>
          <div className="p-6 md:p-8 rounded-2xl border border-border bg-card">
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              AI tools can help with research, brainstorming, editing, and
              drafting. However, AI-generated content must not replace genuine
              expertise, technical verification, or original insight.
            </p>
            <div className="space-y-3">
              {[
                "Review and fact-check all AI-assisted material.",
                "Verify technical instructions, code, and examples.",
                "Remove generic, repetitive, and unsupported statements.",
                "Add original explanations, experience, and useful context.",
                "Disclose AI assistance when it materially contributes to the article.",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    size={14}
                    className="text-primary shrink-0 mt-0.5"
                  />
                  <p className="text-sm text-muted-foreground">{item}</p>
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mt-4">
              We do not accept mass-produced AI articles, unverified technical
              instructions, or content created primarily to manipulate search
              rankings.
            </p>
          </div>
        </div>
      </section>

      {/* How to Submit */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
            Submission Process
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            How to <span className="gradient-text">Submit</span>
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
          Submitting a proposal or article does not guarantee publication.
        </p>
      </section>

      {/* Editorial & Link Policy */}
      <section className="section-alt border-y border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              Policies
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              Editorial &{" "}
              <span className="gradient-text">External Link Policy</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-6 rounded-2xl border border-border bg-card">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center mb-4">
                <FileText size={22} className="text-primary" />
              </div>
              <h3 className="font-bold mb-2">Link Guidelines</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">&bull;</span>
                  External links must provide genuine reader value.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">&bull;</span>
                  Every external link is reviewed independently.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">&bull;</span>
                  Promotional or irrelevant links may be removed.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">&bull;</span>
                  We do not guarantee backlinks, anchor text, or dofollow
                  attributes.
                </li>
              </ul>
            </div>
            <div className="p-6 rounded-2xl border border-border bg-card">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center mb-4">
                <Shield size={22} className="text-primary" />
              </div>
              <h3 className="font-bold mb-2">Content We Don&apos;t Accept</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">&bull;</span>
                  Plagiarized, copied, or spun articles.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">&bull;</span>
                  Generic AI content without human expertise.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">&bull;</span>
                  Paid backlink placement or link exchanges.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">&bull;</span>
                  Misleading reviews or disguised advertisements.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Who Can Contribute */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
            Contributors
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            Who Can <span className="gradient-text">Contribute</span>?
          </h2>
          <p className="text-sm text-muted-foreground mt-3 max-w-lg mx-auto">
            You don&apos;t need a formal writing background or a big company
            name. What matters most is the quality of your knowledge.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            "Software Developers",
            "Frontend Engineers",
            "Backend Engineers",
            "AI Enthusiasts",
            "Technical Writers",
            "Security Professionals",
            "SEO Specialists",
            "Software Reviewers",
            "Tech Educators",
            "Independent Researchers",
            "Students with Expertise",
            "Open Source Contributors",
          ].map((role) => (
            <div
              key={role}
              className="flex items-center gap-2 p-3 rounded-xl border border-border bg-card text-sm"
            >
              <Users size={14} className="text-primary shrink-0" />
              <span className="text-muted-foreground">{role}</span>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="section-alt border-y border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">
              Common Questions
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              Frequently Asked{" "}
              <span className="gradient-text">Questions</span>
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
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center p-8 md:p-12 rounded-2xl border border-border bg-card">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center mx-auto mb-5">
            <PenTool size={26} className="text-primary" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight mb-3">
            Ready to Share Your Knowledge?
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6 leading-relaxed">
            Have a useful tutorial, technical insight, software guide, or
            original idea that deserves to be shared? We&apos;d love to review
            your proposal.
          </p>
          <a
            href={`mailto:${siteConfig.email}?subject=Write%20for%20Us%20-%20Article%20Proposal`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            <Mail size={16} />
            Submit Your Article Proposal
          </a>
          <p className="text-xs text-muted-foreground mt-4">
            Email: {siteConfig.email}
          </p>
        </div>
      </section>

      {/* Newsletter */}
      <section className="section-alt border-t border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16">
          <LazyNewsletter />
        </div>
      </section>
    </>
  );
}
