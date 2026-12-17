import type { Metadata } from "next";
import { QrCodeGeneratorTool } from "./qr-code-generator-tool";
import { generateToolMetadata, ToolJsonLd } from "@/lib/tool-seo";
import Link from "next/link";

const toolConfig = {
  name: "Free QR Code Generator",
  title: "Free QR Code Generator — Create Custom QR Codes Online",
  description:
    "Generate QR codes for URLs, WiFi, vCards, email, phone, SMS, WhatsApp, events, and more. Customize colors, shapes, and add your logo. Download as PNG, SVG, JPEG, or WebP. 100% free, no sign-up, fully private.",
  slug: "qr-code-generator",
  applicationCategory: "UtilitiesApplication",
  keywords: [
    "qr code generator",
    "free qr code generator",
    "qr code maker",
    "online qr code generator",
    "create qr code",
    "custom qr code",
    "qr code with logo",
    "wifi qr code generator",
    "vcard qr code",
    "qr code generator png svg",
    "qr code creator online free",
    "qr code generator no sign up",
    "static qr code generator",
  ],
  featureList: [
    "URL, text, WiFi, vCard, email, phone, SMS, WhatsApp, location, event, and social media QR codes",
    "Custom colors with 10 built-in presets",
    "6 dot styles and 3 corner styles",
    "Logo and image embedding",
    "4 error correction levels",
    "Download as PNG, SVG, JPEG, or WebP",
    "Transparent background support",
    "100% client-side — no data uploaded",
  ],
  audience: "Developers, Marketers, Business Owners, General Users",
  faqs: [
    {
      question: "Is this QR code generator free?",
      answer:
        "Yes, completely free with no limits, no watermarks, and no account required. All QR codes are generated in your browser.",
    },
    {
      question: "Do generated QR codes expire?",
      answer:
        "No. QR codes created here are static — they encode data directly and work indefinitely. There is no tracking URL, redirect service, or subscription tied to them. However, if the destination (such as a website) goes offline, the QR code will still resolve to that address.",
    },
    {
      question: "What content types can I encode in a QR code?",
      answer:
        "This generator supports URLs, plain text, WiFi credentials, vCard contacts, email addresses, phone numbers, SMS messages, WhatsApp links, geographic locations, calendar events, and social media profile links.",
    },
    {
      question: "Can I add my logo to a QR code?",
      answer:
        "Yes. Upload a PNG, JPG, SVG, or WebP logo (up to 2 MB). The generator processes it entirely in your browser and overlays it on the QR code. Use error correction level Q or H for best results, and always test the QR code after adding a logo.",
    },
    {
      question: "What is the difference between PNG and SVG?",
      answer:
        "PNG is a raster format best for digital sharing — social media, messaging, and websites. SVG is a vector format ideal for print materials — business cards, posters, and packaging — because it scales to any size without losing quality.",
    },
    {
      question: "What error correction level should I choose?",
      answer:
        "Level M (15% recovery) is a good default for most uses. Use L for simple data or small output. Use Q or H if you are adding a logo, printing at small sizes, or expect partial obstruction. Higher levels make the QR denser.",
    },
    {
      question: "Does this generator upload my data?",
      answer:
        "No. Your QR code is generated entirely in your browser using JavaScript. The text, WiFi passwords, contact details, and uploaded logos are never sent to any server.",
    },
    {
      question: "Can I create a QR code for WiFi?",
      answer:
        "Yes. Select the WiFi content type, enter your network name (SSID), password, and security type (WPA/WPA2/WPA3, WEP, or open). The generated QR code lets anyone scan to connect instantly.",
    },
    {
      question: "Why is my QR code not scanning?",
      answer:
        "Common reasons include low contrast between foreground and background colors, the QR code being printed too small, excessive logo coverage, or image distortion. Ensure high contrast, use error correction M or higher, print at a reasonable size, and test with your phone camera.",
    },
    {
      question: "Are these static or dynamic QR codes?",
      answer:
        "These are static QR codes. The encoded data is stored directly in the QR pattern, so the destination cannot be changed after creation. Static QR codes do not require a subscription or redirect service. Dynamic QR codes, which allow URL editing and analytics, are not offered here.",
    },
  ],
};

export const metadata: Metadata = generateToolMetadata(toolConfig);

export default function QrCodeGeneratorPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <ToolJsonLd config={toolConfig} />

      {/* ── Hero ── */}
      <div className="text-center mb-10">
        <h1 className="text-3xl sm:text-4xl lg:text-[2.5rem] font-extrabold tracking-tight mb-3">
          Free QR Code Generator
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto text-[15px] leading-relaxed">
          Create custom QR codes for URLs, WiFi, contacts, email, events, and
          more. Add your logo, pick colors and styles, then download as PNG,
          SVG, JPEG, or WebP. Everything runs in your browser&nbsp;&mdash;
          nothing is uploaded.
        </p>
      </div>

      {/* ── Tool ── */}
      <QrCodeGeneratorTool />

      {/* ── Supporting Content ── */}
      <section className="mt-20 max-w-3xl mx-auto prose prose-neutral dark:prose-invert">
        <h2>How to Create a QR Code</h2>
        <p>
          Generating a QR code takes seconds. Choose a content type&nbsp;&mdash;
          URL, text, WiFi, vCard, email, or any of the eleven supported
          types&nbsp;&mdash; then fill in the details. The live preview updates
          instantly. When you are happy with the design, download the file in
          your preferred format.
        </p>
        <ol>
          <li>
            <strong>Select a content type</strong> using the tabs at the top of
            the generator.
          </li>
          <li>
            <strong>Enter your information</strong> in the fields that appear.
            For WiFi, provide the network name, password, and security type.
          </li>
          <li>
            <strong>Customize the design</strong> with color presets, dot
            styles, corner shapes, or upload your logo.
          </li>
          <li>
            <strong>Download</strong> as PNG for digital use or SVG for
            print. JPEG and WebP are also available.
          </li>
        </ol>

        <h2>Supported QR Code Types</h2>
        <p>
          This generator handles the most common QR code content types used in
          business, marketing, and everyday sharing:
        </p>
        <ul>
          <li>
            <strong>URL</strong>&nbsp;&mdash; Encode any website address. Users
            scan to open the page directly.
          </li>
          <li>
            <strong>Plain Text</strong>&nbsp;&mdash; Store a note, message, or
            any UTF-8 text up to approximately 2,953 characters.
          </li>
          <li>
            <strong>WiFi</strong>&nbsp;&mdash; Let guests connect to your
            network by scanning. Supports WPA, WPA2, WPA3, WEP, and open
            networks.
          </li>
          <li>
            <strong>vCard (Contact)</strong>&nbsp;&mdash; Encode a full contact
            card with name, organization, phone numbers, email, website, and
            address.
          </li>
          <li>
            <strong>Email</strong>&nbsp;&mdash; Open a pre-filled email
            compose window with address, subject, and body.
          </li>
          <li>
            <strong>Phone</strong>&nbsp;&mdash; Dial a number instantly when
            scanned.
          </li>
          <li>
            <strong>SMS</strong>&nbsp;&mdash; Open the messaging app with a
            pre-filled phone number and optional message.
          </li>
          <li>
            <strong>WhatsApp</strong>&nbsp;&mdash; Open a WhatsApp
            conversation with a phone number and optional pre-filled text.
          </li>
          <li>
            <strong>Location</strong>&nbsp;&mdash; Link to a Google Maps
            search query or specific GPS coordinates.
          </li>
          <li>
            <strong>Event</strong>&nbsp;&mdash; Create a calendar event in
            iCalendar format with title, location, times, and description.
          </li>
          <li>
            <strong>Social Media</strong>&nbsp;&mdash; Link directly to a
            profile on Instagram, Facebook, LinkedIn, YouTube, TikTok, X,
            GitHub, or any custom URL.
          </li>
        </ul>

        <h2>Customize Your QR Code</h2>
        <p>
          Beyond basic black-and-white, the customization studio gives you
          full control over how your QR code looks:
        </p>
        <ul>
          <li>
            <strong>Color presets</strong>&nbsp;&mdash; Choose from ten
            pre-tested color combinations, or set any hex color for foreground
            and background.
          </li>
          <li>
            <strong>Dot styles</strong>&nbsp;&mdash; Square, dots, rounded,
            pill, classy, or elegant module shapes.
          </li>
          <li>
            <strong>Corner styles</strong>&nbsp;&mdash; Customize the three
            finder patterns (the large squares in the corners) separately from
            the data modules.
          </li>
          <li>
            <strong>Logo embedding</strong>&nbsp;&mdash; Upload a logo that is
            centered over the QR code. Processing happens locally; your image
            is never uploaded. Use error correction Q or H when adding a logo.
          </li>
          <li>
            <strong>Transparent background</strong>&nbsp;&mdash; Remove the
            background for use on colored surfaces.
          </li>
        </ul>
        <p>
          For consistent scanning, use a dark foreground on a light background.
          The generator warns you if the contrast is too low.
        </p>

        <h2>Download Formats&nbsp;&mdash; PNG, SVG, JPEG, and WebP</h2>
        <p>
          Every generated QR code can be downloaded in four formats:
        </p>

        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Format</th>
                <th>Best For</th>
                <th>Key Benefit</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>PNG</strong></td>
                <td>Digital sharing, websites, messaging</td>
                <td>Broad compatibility, supports transparency</td>
              </tr>
              <tr>
                <td><strong>SVG</strong></td>
                <td>Print, design tools, large formats</td>
                <td>Scales to any size without pixelation</td>
              </tr>
              <tr>
                <td><strong>JPEG</strong></td>
                <td>Email attachments, documents</td>
                <td>Small file size, universal support</td>
              </tr>
              <tr>
                <td><strong>WebP</strong></td>
                <td>Web pages, modern applications</td>
                <td>Efficient compression with quality</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          For print materials such as business cards, posters, or packaging,
          SVG is the recommended format because it remains sharp at any
          resolution.
        </p>

        <h2>Static QR Codes&nbsp;&mdash; Do They Expire?</h2>
        <p>
          QR codes generated here are <strong>static</strong>. The data is
          encoded directly into the pattern of the QR image. This means:
        </p>
        <ul>
          <li>
            The encoded destination cannot be changed after creation.
          </li>
          <li>
            The QR code does not expire or stop working over time.
          </li>
          <li>
            There is no dependency on a redirect service or subscription.
          </li>
          <li>
            No scan analytics are collected by ByteVerse.
          </li>
        </ul>
        <p>
          If the destination itself changes&nbsp;&mdash; for example, a website
          URL is taken offline&nbsp;&mdash; the QR code will still point to
          that address. Dynamic QR codes, which allow changing the destination
          after creation, typically require a third-party service and are not
          offered here.
        </p>

        <h2>QR Code Error Correction Explained</h2>
        <p>
          Every QR code includes error correction data that allows it to be
          read even if part of the image is damaged, dirty, or obstructed.
          There are four levels:
        </p>
        <ul>
          <li><strong>L (Low)</strong>&nbsp;&mdash; Recovers approximately 7% of data. Produces the simplest, least dense QR code. Best for clean digital environments.</li>
          <li><strong>M (Medium)</strong>&nbsp;&mdash; Recovers approximately 15%. The recommended default for general use.</li>
          <li><strong>Q (Quartile)</strong>&nbsp;&mdash; Recovers approximately 25%. Useful when adding a logo or for outdoor signage.</li>
          <li><strong>H (High)</strong>&nbsp;&mdash; Recovers approximately 30%. Best for QR codes with large logos or expected wear.</li>
        </ul>
        <p>
          Higher error correction makes the QR code denser (more modules), so
          it may be harder to scan at very small print sizes. Use M or Q for
          most scenarios.
        </p>

        <h2>Tips for Scannable QR Codes</h2>
        <ul>
          <li>
            <strong>Use high contrast</strong>&nbsp;&mdash; Dark modules on a
            light background scan most reliably. Avoid light-on-light or
            dark-on-dark combinations.
          </li>
          <li>
            <strong>Keep a quiet zone</strong>&nbsp;&mdash; Leave empty space
            around the QR code. The generator adds this automatically, but do
            not crop it away.
          </li>
          <li>
            <strong>Print at a reasonable size</strong>&nbsp;&mdash; As a
            guideline, the QR code should be at least 2&nbsp;cm (0.8&nbsp;in)
            per side for close-range scanning and larger for distance.
          </li>
          <li>
            <strong>Limit logo coverage</strong>&nbsp;&mdash; If adding a
            logo, keep it small (20% or less of the QR area) and use higher
            error correction.
          </li>
          <li>
            <strong>Test before printing</strong>&nbsp;&mdash; Always scan your
            QR code with a real phone camera or scanning app before distributing.
          </li>
          <li>
            <strong>Keep data short</strong>&nbsp;&mdash; Shorter data produces
            a less dense QR code that is easier to scan. Use URL shorteners if
            needed.
          </li>
        </ul>

        <h2>Common QR Code Use Cases</h2>
        <div className="not-prose grid grid-cols-1 sm:grid-cols-2 gap-4 my-8">
          {[
            { title: "Websites & Landing Pages", desc: "Print QR codes on flyers, posters, or packaging to direct customers to a URL." },
            { title: "WiFi Sharing", desc: "Display a QR code in your office, café, or Airbnb so guests connect without asking for the password." },
            { title: "Business Cards", desc: "Encode a vCard with your contact details. Scan to save instantly — no typing needed." },
            { title: "Restaurant Menus", desc: "Replace printed menus with a QR code linking to a digital menu page." },
            { title: "Events & Tickets", desc: "Share event details as a calendar invite. Attendees scan to add it to their calendar." },
            { title: "Product Packaging", desc: "Link to product instructions, warranty registration, or support pages." },
            { title: "Social Media Profiles", desc: "Let people follow you on Instagram, TikTok, LinkedIn, or YouTube with a single scan." },
            { title: "Payments & Invoices", desc: "Link to a payment page or invoice URL for quick checkout." },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-border bg-card p-4">
              <h3 className="text-sm font-semibold text-foreground mb-1">{item.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <h2>Privacy and Browser-Based Processing</h2>
        <p>
          Unlike many online QR code generators, ByteVerse processes
          everything in your browser. The text you type, the WiFi password you
          enter, the contact details you fill in, and the logo you
          upload&nbsp;&mdash; none of it is sent to a server. The QR code is
          rendered using JavaScript on your device.
        </p>
        <p>
          This approach means your data stays private. There are no server-side
          logs of your QR code content, no third-party QR generation APIs
          involved, and no account required.
        </p>

        <h2>Related Tools</h2>
        <p>
          ByteVerse offers a growing collection of free browser-based tools.
          These may be useful alongside the QR Code Generator:
        </p>
        <ul>
          <li><Link href="/tools/url-encoder-decoder">URL Encoder &amp; Decoder</Link>&nbsp;&mdash; Encode or decode URLs for use in QR payloads.</li>
          <li><Link href="/tools/base64-encoder-decoder">Base64 Encoder &amp; Decoder</Link>&nbsp;&mdash; Encode data for embedding in URLs or text.</li>
          <li><Link href="/tools/meta-tag-generator">Meta Tag Generator</Link>&nbsp;&mdash; Generate SEO metadata for the pages your QR codes link to.</li>
          <li><Link href="/tools/schema-markup-generator">Schema Markup Generator</Link>&nbsp;&mdash; Create structured data for better search visibility.</li>
          <li><Link href="/tools/password-generator">Password Generator</Link>&nbsp;&mdash; Generate strong passwords for your WiFi QR codes.</li>
        </ul>

        <h2>Frequently Asked Questions</h2>

        <h3>Is this QR code generator free?</h3>
        <p>
          Yes, completely free with no limits, no watermarks, and no account
          required. All QR codes are generated in your browser.
        </p>

        <h3>Do generated QR codes expire?</h3>
        <p>
          No. QR codes created here are static&nbsp;&mdash; they encode data
          directly and work indefinitely. There is no tracking URL, redirect
          service, or subscription tied to them.
        </p>

        <h3>Can I create a QR code for WiFi?</h3>
        <p>
          Yes. Select the WiFi tab, enter your network name (SSID), password,
          and security type. Scanning the resulting QR code connects the device
          to your network automatically on most smartphones.
        </p>

        <h3>Can I add a logo to my QR code?</h3>
        <p>
          Yes. Upload any image file (PNG, JPG, SVG, or WebP up to 2 MB). The
          logo is processed locally and placed in the center of the QR code.
          We recommend error correction Q or H and testing with a phone
          camera after adding a logo.
        </p>

        <h3>What is the difference between static and dynamic QR codes?</h3>
        <p>
          Static QR codes store the destination directly in the image. They
          work forever and do not depend on a redirect service. Dynamic QR
          codes use a short URL that redirects to your destination, allowing
          you to change the target later and track scans — but they typically
          require an account and may expire if the service is discontinued.
          This generator creates static QR codes only.
        </p>

        <h3>What is the maximum data a QR code can hold?</h3>
        <p>
          The maximum capacity depends on the encoding mode and error
          correction level. In byte mode, a version-40 QR code with error
          correction L can hold 2,953 bytes. For most practical uses like URLs
          and short text, this is more than enough. Longer data produces a
          denser QR code that may be harder to scan at small sizes.
        </p>

        <h3>Should I use PNG or SVG?</h3>
        <p>
          Use PNG for digital sharing (websites, messaging, email). Use SVG
          for print materials&nbsp;&mdash; it scales to any size without
          pixelation, making it ideal for business cards, posters, and
          packaging.
        </p>

        <h3>Why is my QR code not scanning?</h3>
        <p>
          Common causes include insufficient contrast between foreground and
          background colors, the QR code being printed too small, excessive
          logo coverage blocking data modules, or the image being distorted or
          cropped. Try increasing contrast, using a larger print size, reducing
          logo size, and raising the error correction level.
        </p>

        <h3>Does the QR code generator upload my data?</h3>
        <p>
          No. All processing happens in your browser using JavaScript. WiFi
          passwords, contact details, and uploaded logos never leave your
          device.
        </p>

        <h3>Can I use generated QR codes for commercial purposes?</h3>
        <p>
          Yes. QR codes generated here are free for personal and commercial
          use with no restrictions.
        </p>
      </section>
    </main>
  );
}
