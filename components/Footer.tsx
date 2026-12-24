import Link from "next/link";
import Image from "next/image";
import config from "@/config";
import logo from "@/app/icon.png";
import AdSlot from "@/components/AdSlot";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram, faXTwitter, faTiktok } from "@fortawesome/free-brands-svg-icons";

// Add the Footer to the bottom of your landing page and more.
// The support link is connected to the config.js file. If there's no config.mailgun.supportEmail, the link won't be displayed.

const Footer = () => {
  return (
    <footer className="bg-base-200 border-t border-base-content/10">
      {/* The only ad placement on the site for now */}
      <AdSlot className="max-w-4xl mx-auto px-4 pt-8" />
      <div className="max-w-7xl mx-auto px-8 py-24">
        <div className=" flex lg:items-start md:flex-row md:flex-nowrap flex-wrap flex-col">
          <div className="w-64 flex-shrink-0 md:mx-0 mx-auto text-center md:text-left">
            <Link
              href="/#"
              aria-current="page"
              className="flex gap-2 justify-center md:justify-start items-center"
            >
              <Image
                src={logo}
                alt={`${config.appName} logo`}
                priority={true}
                className="w-6 h-6"
                width={24}
                height={24}
              />
              <strong className="font-extrabold tracking-tight text-base md:text-lg">
                {config.appName}
              </strong>
            </Link>

            <p className="mt-3 text-sm text-base-content/80">
              {config.appDescription}
            </p>
            <p className="mt-3 text-sm text-base-content/60">
              Copyright © {new Date().getFullYear()} - All rights reserved
            </p>
            <span
              className="mt-4"
              style={{ display: "inline-block", textAlign: "center", fontFamily: "system-ui,sans-serif", lineHeight: 1 }}
            >
              <a
                href="https://tools.launchllama.co/products/influanto"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: "block", lineHeight: 0 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://tools.launchllama.co/featured-badge-white.jpg?v=5"
                  alt="Launch Llama Tools"
                  width={200}
                  height={52}
                  style={{ display: "block", border: 0 }}
                />
              </a>
              <a
                href="https://mcpshelf.co/?utm_source=badge&utm_medium=referral"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: "block", marginTop: -2, paddingTop: 0, fontSize: 7, fontWeight: 600, color: "#888", textDecoration: "none", lineHeight: 1, letterSpacing: "0.02em" }}
              >
                Launch your MCP
              </a>
            </span>
          </div>
          <div className="flex-grow flex flex-wrap justify-center -mb-10 md:mt-0 mt-10 text-center">
            <div className="lg:w-1/4 md:w-1/3 w-full px-4">
              <div className="footer-title font-semibold text-base-content tracking-widest text-sm md:text-left mb-3">
                LINKS
              </div>

              <div className="flex flex-col justify-center items-center md:items-start gap-2 mb-10 text-sm">
                {config.mailgun.supportEmail && (
                  <a
                    href={`mailto:${config.mailgun.supportEmail}`}
                    target="_blank"
                    className="link link-hover"
                    aria-label="Contact Support"
                  >
                    Support
                  </a>
                )}
                <Link href="/#pricing" className="link link-hover">
                  Pricing
                </Link>
                <Link href="/tools" className="link link-hover">
                  FREE Music Tools
                </Link>

                <Link href="/blog" className="link link-hover">
                  Blog
                </Link>

                <Link href="/how-to-start" className="link link-hover">
                  How To Start Guide
                </Link>

                 <Link href="/how-to-setup-your-store" className="link link-hover">
                  How To Setup Your Store 
                </Link>
              </div>
            </div>

            <div className="lg:w-1/4 md:w-1/3 w-full px-4">
              <div className="footer-title font-semibold text-base-content tracking-widest text-sm md:text-left mb-3">
                FEATURES
              </div>

              <div className="flex flex-col justify-center items-center md:items-start gap-2 mb-10 text-sm">
                <Link href="/link-in-bio" className="link link-hover">Link in Bio</Link>
                <Link href="/newsletter" className="link link-hover">Newsletter &amp; Mailing List</Link>
                <Link href="/split-sheets" className="link link-hover">Split Sheets</Link>
                <Link href="/Split-Sheet-Generator" className="link link-hover">Split Sheet Generator</Link>
                <Link href="/Split-Sheet-Template" className="link link-hover">Split Sheet Template</Link>
                <Link href="/qr-code-generator" className="link link-hover">QR Code Generator</Link>
                <Link href="/playlist-curator-tool" className="link link-hover">Spotify Playlist Curator Tool</Link>
              </div>
            </div>

            <div className="lg:w-1/4 md:w-1/3 w-full px-4">
              <div className="footer-title font-semibold text-base-content tracking-widest text-sm md:text-left mb-3">
                SOCIAL MEDIA
              </div>

              <div className="flex flex-col justify-center items-center md:items-start gap-2 mb-10 text-sm">
                <Link href="https://instagram.com/_influanto" target="_blank" className="link link-hover inline-flex items-center gap-2">
                  <FontAwesomeIcon icon={faInstagram} className="w-4 h-4" aria-hidden="true" />
                  Instagram
                </Link>
                <Link href="https://X.com/_influanto" target="_blank" className="link link-hover inline-flex items-center gap-2">
                  <FontAwesomeIcon icon={faXTwitter} className="w-4 h-4" aria-hidden="true" />
                  Twitter(X)
                </Link>
                <Link href="https://Tiktok.com/@_influanto" target="_blank" className="link link-hover inline-flex items-center gap-2">
                  <FontAwesomeIcon icon={faTiktok} className="w-4 h-4" aria-hidden="true" />
                  TikTok
                </Link>
              </div>
            </div>


            <div className="lg:w-1/4 md:w-1/3 w-full px-4">
              <div className="footer-title font-semibold text-base-content tracking-widest text-sm md:text-left mb-3">
                LEGAL
              </div>

              <div className="flex flex-col justify-center items-center md:items-start gap-2 mb-10 text-sm">
                <Link href="/tos" className="link link-hover">
                  Terms of services
                </Link>
                <Link href="/privacy-policy" className="link link-hover">
                  Privacy policy
                </Link>
              </div>
            </div>
         
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
