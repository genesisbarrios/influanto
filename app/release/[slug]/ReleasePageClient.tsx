"use client"
/* eslint-disable */
import React, { useEffect, useState } from 'react';
import * as HeroPatterns from 'hero-patterns';
import apiClient from "@/libs/api";
import MetaPixel, { trackStreamingClick, trackMerchClick, trackLinkClick } from "@/components/MetaPixel";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faInstagram, faFacebook, faTelegram, faTiktok, faSoundcloud, faLinkedin, faApple, faAmazon, faEtsy, faYoutube, faPatreon, faGithub, faWebAwesome, faWebflow, faTwitter, faSpotify, faBandcamp, faDeezer, faYoutubeSquare } from "@fortawesome/free-brands-svg-icons";
import { faGlobe } from "@fortawesome/free-solid-svg-icons";
import { usePathname } from 'next/navigation'
import NewsletterSignup from "@/components/NewsletterSignup";
import EpkTemplate from "@/components/EpkTemplate";
import { loadFont } from "@/libs/fonts";
import { getVideoEmbedUrl } from "@/libs/videoEmbed";
import { PLATFORM_COLORS } from "@/libs/platformColors";
import { epkMusicLinks } from "@/libs/streamingLinks";
import { normalizeUrl, BEAT_STORES, BeatStore } from "@/libs/urls";
import ViewOnMobileQR from "@/components/ViewOnMobileQR";

const fallbackImageUrl = "https://images.pexels.com/photos/399772/pexels-photo-399772.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1";

const ReleasePageView = () => {
  // Core state
  const [slug, setSlug] = useState("");
  const [user, setUser] = useState<any>(null);
  const [userName, setUserName] = useState("");
  const [releasePage, setReleasePage] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [alert, setAlert] = useState("");

  // Color states
  const [bgColor, setBgColor] = useState("");
  const [textColor, setTextColor] = useState("");
  const [linksColor, setLinksColor] = useState("");

  // Social media states
  const [instagram, setInstagram] = useState("");
  const [twitter, setTwitter] = useState("");
  const [facebook, setFacebook] = useState("");
  const [linkedin, setLinkedIn] = useState("");
  const [youtube, setYouTube] = useState("");
  const [tiktok, setTikTok] = useState("");
  const [github, setGithub] = useState("");
  const [patreon, setPatreon] = useState("");
  const [substack, setSubstack] = useState("");
  const [telegram, setTelegram] = useState("");
  const [etsy, setEtsy] = useState("");
  const [website, setWebsite] = useState("");
  const [spotify, setSpotify] = useState("");
  const [appleMusic, setAppleMusic] = useState("");
  const [tidal, setTidal] = useState("");
  const [amazonMusic, setAmazonMusic] = useState("");
  const [soundcloud, setSoundCloud] = useState("");
  const [deezer, setDeezer] = useState("");
  const [pandora, setPandora] = useState("");
  const [youtubeMusic, setYouTubeMusic] = useState("");
  const [bandcamp, setBandcamp] = useState("");
  const [soundxyz, setSoundxyz] = useState("");

  // Merch states
  const [merchProducts, setMerchProducts] = useState<any[]>([]);
  const [isLoadingMerch, setIsLoadingMerch] = useState(false);

  const pathname = usePathname();

  // Extract slug from pathname
  useEffect(() => {
    if (pathname) {
      const extractedSlug = pathname.split("/")[2];
      if (extractedSlug && extractedSlug !== slug) {
        console.log('🔗 Setting slug:', extractedSlug);
        setSlug(extractedSlug);
      }
    }
  }, [pathname]);

  // Function to fetch merch products
  const fetchMerchProducts = async (userId: string, selectedProductIds: string[]) => {
    if (!selectedProductIds || selectedProductIds.length === 0) {
      setMerchProducts([]);
      return;
    }

    console.log('🛍️ Fetching merch products for release page...');
    setIsLoadingMerch(true);
    try {
      const response = await fetch(`/api/products/${userId}`);
      if (response.ok) {
        const data = await response.json();
        const allProducts: any[] = Array.isArray(data) ? data : (data.products ?? []);
        const filteredProducts = allProducts.filter((product: any) =>
          selectedProductIds.includes(product.id)
        );
        console.log('✅ Filtered merch products:', filteredProducts);
        setMerchProducts(filteredProducts);
      } else {
        console.error('❌ Error fetching products');
        setMerchProducts([]);
      }
    } catch (error) {
      console.error('❌ Network error:', error);
      setMerchProducts([]);
    } finally {
      setIsLoadingMerch(false);
    }
  };

  // Main data fetching function
  const getReleasePage = async () => {
    if (!slug) {
      console.log('⏳ No slug available yet');
      return;
    }

    console.log('🚀 Fetching release page data for slug:', slug);
    setIsLoading(true);
    
    try {
      const response = await apiClient.get(`/release/${slug}`);
      const data = response.data;

      console.log('✅ Release page data received:', data);

      // Set user data
      if (data.user) {
        setUser(data.user);
        setUserName(data.user.username || data.user.name || "");
        
        // Set all social media states
        setInstagram(data.user.instagram || "");
        setTwitter(data.user.twitter || "");
        setFacebook(data.user.facebook || "");
        setLinkedIn(data.user.linkedin || "");
        setYouTube(data.user.youtube || "");
        setTikTok(data.user.tiktok || "");
        setGithub(data.user.github || "");
        setPatreon(data.user.patreon || "");
        setSubstack(data.user.substack || "");
        setTelegram(data.user.telegram || "");
        setEtsy(data.user.etsy || "");
        setSpotify(data.user.spotify || "");
        setAppleMusic(data.user.appleMusic || "");
        setTidal(data.user.tidal || "");
        setAmazonMusic(data.user.amazonMusic || "");
        setSoundCloud(data.user.soundcloud || "");
        setDeezer(data.user.deezer || "");
        setPandora(data.user.pandora || "");
        setYouTubeMusic(data.user.youtubeMusic || "");
        setBandcamp(data.user.bandcamp || "");
        setSoundxyz(data.user.soundxyz || "");
        setWebsite(data.user.website || "");
      }
      
      // Set release page data
      if (data.releasePage) {
        setReleasePage(data.releasePage);
        setBgColor(data.releasePage.bgColor || "");
        setTextColor(data.releasePage.textColor || "");
        setLinksColor(data.releasePage.linksColor || "");

        // Fetch merch if available
        if (data.releasePage.selectedProducts && data.releasePage.selectedProducts.length > 0 && data.user?.id) {
          await fetchMerchProducts(data.user.id, data.releasePage.selectedProducts);
        }
      }

    } catch (e: any) {
      console.error('❌ Error in getReleasePage:', e);
      setAlert(e?.message || 'Failed to load release page');
    } finally {
      setIsLoading(false);
    }
  };

  // Call getReleasePage when slug changes
  useEffect(() => {
    if (slug) {
      getReleasePage();
    }
  }, [slug]);

  // Track page visit once release page data is loaded
  useEffect(() => {
    if (releasePage?.id) {
      fetch('/api/analytics/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ releasePageId: releasePage.id }),
      }).catch(() => {});
    }
  }, [releasePage?.id]);

  // <title>/<meta> tags are set server-side via generateMetadata in page.tsx
  // (needed for share-preview crawlers, which don't execute this JS). This
  // effect only adds JSON-LD structured data for Google rich results, since
  // Google's crawler does execute client JS and picks up injected script tags.
  useEffect(() => {
    if (user && releasePage && slug && userName) {
      const userDisplayName = user.name || userName;
      const imageUrl = releasePage.image || user.image || fallbackImageUrl;

      let structuredData = document.querySelector('#music-structured-data');
      if (!structuredData) {
        structuredData = document.createElement('script');
        structuredData.setAttribute('type', 'application/ld+json');
        structuredData.setAttribute('id', 'music-structured-data');
        document.head.appendChild(structuredData);
      }

      const structuredDataContent = {
        "@context": "https://schema.org",
        "@type": "MusicRelease",
        "name": releasePage.name,
        "description": releasePage.description || `${userDisplayName}'s latest release`,
        "image": imageUrl,
        "url": `https://influanto.com/release/${slug}`,
        "datePublished": releasePage.releaseDate || new Date().toISOString(),
        "byArtist": {
          "@type": "MusicGroup",
          "name": userDisplayName,
          "url": `https://influanto.com/${userName}`
        },
        "recordLabel": {
          "@type": "Organization",
          "name": "Independent"
        }
      };

      structuredData.textContent = JSON.stringify(structuredDataContent);
    }
  }, [user, userName, releasePage, slug]);

  // Set background color / pattern / image
  useEffect(() => {
    const HP = HeroPatterns as Record<string, (color: string, opacity: number) => string>;
    const { bgMode, patternId, patternFg, patternBg, patternOpacity, bgImageCustom, bgImage, pageBgColor } = releasePage || {};
    const effectivePatternId = patternId || Object.keys(HP)[0];

    if (bgMode === 'pattern' && HP[effectivePatternId]) {
      document.body.style.backgroundImage = HP[effectivePatternId](patternFg || '#000000', patternOpacity ?? 0.5);
      document.body.style.backgroundColor = patternBg || '#ffffff';
      document.body.style.backgroundSize = '';
      document.body.style.backgroundPosition = '';
    } else if (bgMode === 'upload' && bgImageCustom) {
      document.body.style.backgroundImage = `url('${bgImageCustom}')`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundColor = '';
    } else if (bgMode === 'image' && bgImage) {
      document.body.style.backgroundImage = `url('${bgImage}')`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundColor = '';
    } else if (bgMode === 'solid' && pageBgColor) {
      document.body.style.backgroundImage = 'none';
      document.body.style.backgroundColor = pageBgColor;
      document.body.style.backgroundSize = '';
      document.body.style.backgroundPosition = '';
    } else if (bgColor) {
      document.documentElement.style.setProperty("--bg-color", bgColor);
      document.body.style.backgroundColor = bgColor;
      document.body.style.backgroundImage = 'none';
      document.body.style.backgroundSize = '';
      document.body.style.backgroundPosition = '';
    } else {
      document.body.style.backgroundImage = 'none';
      document.body.style.backgroundColor = '#000000';
      document.body.style.backgroundSize = '';
      document.body.style.backgroundPosition = '';
    }

    return () => {
      document.body.style.backgroundColor = "";
      document.body.style.backgroundImage = "";
    };
  }, [releasePage, bgColor]);

  // Utility functions
  function isYouTubeLinkCheck(url: string): boolean {
    const youtubeRegex = /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com|youtu\.be)\/.+$/i;
    return youtubeRegex.test(url);
  }

  function getYouTubeVideoId(url: string): string | null {
    const match = url.match(/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
  }

  function getYouTubeEmbedUrl(url: string): string {
    const videoIdMatch = url.match(/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    const playlistIdMatch = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    const videoId = videoIdMatch ? videoIdMatch[1] : null;
    const playlistId = playlistIdMatch ? playlistIdMatch[1] : null;

    if (videoId && playlistId) {
      return `https://www.youtube.com/embed/${videoId}?list=${playlistId}`;
    } else if (videoId) {
      return `https://www.youtube.com/embed/${videoId}`;
    } else if (playlistId) {
      return `https://www.youtube.com/embed/videoseries?list=${playlistId}`;
    }
    return url; // Fallback to the original URL if no match
  }

  function getPlatformName(url: string): string {
    if (url.includes("spotify.com")) return "Spotify";
    if (url.includes("apple.com")) return "Apple Music";
    if (url.includes("tidal.com")) return "Tidal";
    if (url.includes("youtube.com") || url.includes("youtu.be")) return "YouTube";
    if (url.includes("soundcloud.com")) return "SoundCloud";
    if (url.includes("deezer.com")) return "Deezer";
    if (url.includes("pandora.com")) return "Pandora";
    if (url.includes("bandcamp.com")) return "Bandcamp";
    if (url.includes("sound.xyz")) return "Sound.xyz";
    if (url.includes("amazon.com")) return "Amazon Music";
    
    // Default case: Extract the name before the first dot
    const match = url.match(/:\/\/(www\.)?([^\.]+)/);
    return match ? match[2] : "Unknown Platform";
  }

  function getPlatformIcon(platformName: string) {
    switch (platformName.toLowerCase()) {
      case "spotify":
        return faSpotify;
      case "apple music":
        return faApple;
      case "tidal":
        return null; // no Font Awesome icon: rendered as /tidal.png
      case "youtube":
        return faYoutube;
      case "soundcloud":
        return faSoundcloud;
      case "deezer":
        return faDeezer;
      case "pandora":
        return faGlobe; // Replace with Pandora icon if available
      case "bandcamp":
        return faBandcamp;
      case "sound.xyz":
        return faGlobe; // Replace with Sound.xyz icon if available
      case "amazon music":
        return faAmazon;
      default:
        return faGlobe; // Default icon
    }
  }

  // Render merch section
const renderMerchSection = () => {
  const customMerchItems = (releasePage?.customMerchLinks || [])
    .filter((l: any) => l?.url)
    .map((l: any, i: number) => ({ id: `custom-${i}`, title: l.name || 'Merch', url: l.url, images: l.image ? [l.image] : [], isCustom: true }));

  const hasSelectedProducts = releasePage?.selectedProducts && releasePage.selectedProducts.length > 0;
  if (!hasSelectedProducts && customMerchItems.length === 0) {
    return null;
  }

  const merchItems = [...merchProducts, ...customMerchItems];

  return (
    <div style={{ 
      marginTop: "40px", 
      marginBottom: "40px",
      width: "100%",
      maxWidth: typeof window !== 'undefined' && window.innerWidth <= 768 ? "95%" : "60%",
      margin: "40px auto"
    }}>
      <div style={{ 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "center", 
        marginBottom: "20px" 
      }}>
        <h3 style={{ 
          color: textColor || "white", 
          margin: 0, 
          fontSize: "18px", 
          fontWeight: "bold" 
        }}>
          Merch
        </h3>
      </div>

      {isLoadingMerch ? (
        <div style={{ 
          textAlign: "center", 
          color: textColor || "white", 
          padding: "20px" 
        }}>
          Loading merch...
        </div>
      ) : merchItems.length === 0 ? (
        <div style={{
          textAlign: "center",
          color: textColor || "white",
          padding: "20px"
        }}>
          No merch available
        </div>
      ) : (
        <div
          className="grid grid-cols-2 md:grid-cols-3"
          style={{
            gap: "20px",
            padding: "0 20px"
          }}
        >
          {merchItems.map((product: any) => (
            <div
              key={product.id}
              style={{
                backgroundColor: bgColor || "rgba(255, 255, 255, 0.1)",
                borderRadius: "10px",
                padding: "15px",
                textAlign: "center",
                border: `1px solid ${linksColor || "white"}20`,
                transition: "transform 0.2s ease",
                cursor: "pointer"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "scale(1.05)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
              }}
              onClick={() => {
                if (product.url) {
                  trackMerchClick(product.title, product.url);
                  window.open(product.url, '_blank');
                }
              }}
            >
              {product.images && product.images[0] && (
                <img
                  src={product.images[0]}
                  referrerPolicy="no-referrer"
                  alt={product.title}
                  style={{
                    width: "100%",
                    height: "150px",
                    objectFit: "cover",
                    borderRadius: "8px",
                    marginBottom: "10px"
                  }}
                  onError={(e) => {
                    e.currentTarget.src = 'https://via.placeholder.com/150x150/4ecdc4/ffffff?text=Merch';
                  }}
                />
              )}
              
              <div style={{
                color: textColor || "white",
                fontSize: "14px",
                fontWeight: "bold",
                marginBottom: "5px",
                lineHeight: "1.2"
              }}>
                {product.title || 'Untitled Product'}
              </div>
              
              {!product.isCustom && (
                <div style={{
                  color: linksColor || "white",
                  fontSize: "16px",
                  fontWeight: "bold",
                  marginBottom: "10px"
                }}>
                  ${product.variants?.[0]?.price || product.price || 'N/A'}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

  useEffect(() => { loadFont(releasePage?.font); }, [releasePage?.font]);

  // Loading state
  if (isLoading || !slug) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        backgroundColor: "transparent",
        color: textColor || "white"
      }}>
        Loading release page...
      </div>
    );
  }

  // Error state
  if (!user || !releasePage) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        backgroundColor: "transparent",
        color: textColor || "white"
      }}>
        {alert || "Release page not found"}
      </div>
    );
  }

  const font = releasePage?.font || 'inherit';

  // Shared by the release layout and the EPK template
  const featuredVideoEl = releasePage.video ? (
            <div style={{ marginBottom: "30px" }}>
              <div 
                className="video-responsive"
                style={{
                  position: "relative",
                  paddingBottom: "56.25%", // 16:9 aspect ratio (9/16 = 0.5625)
                  height: 0,
                  overflow: "hidden",
                  borderRadius: "12px",
                  backgroundColor: "#000"
                }}
              >
                <iframe
                  style={{ 
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    border: "none"
                  }}
                  src={getVideoEmbedUrl(releasePage.video) || getYouTubeEmbedUrl(releasePage.video)}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title="Featured Video"
                />
              </div>
            </div>
          ) : null;

  const renderLinkRows = (rowLinks: { url: string; name: string }[] = []) => rowLinks.map((link: { url: string; name: string }, index: number) => {
            if (!link.url) return null;
            
            const platformName = getPlatformName(link.url);
            const platformIcon = getPlatformIcon(platformName);
            const buttonText = ["Amazon Music", "Bandcamp", "Sound.xyz"].includes(platformName)
              ? "Buy / Stream"
              : "Stream";

            return (
              <div key={index} data-reveal className="hover-lift" style={{
                ["--reveal-delay" as any]: `${Math.min(index, 8) * 60}ms`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "20px",
                padding: "10px",
                backgroundColor: bgColor || "rgba(255, 255, 255, 0.1)",
                borderRadius: "8px"
              }}>
                <div style={{ 
                  display: "flex", 
                  alignItems: "center", 
                  flex: 1,
                  fontFamily: font
                }}>
                  {platformName === "Tidal" ? (
                    // Font Awesome has no Tidal icon
                    <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "20px", height: "20px", marginRight: "10px", borderRadius: "50%", backgroundColor: "#fff", padding: 2, boxSizing: "border-box", flexShrink: 0 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/tidal.png" alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    </span>
                  ) : platformIcon && (
                    <FontAwesomeIcon
                      icon={platformIcon}
                      style={{
                        marginRight: "10px",
                        fontSize: "20px",
                        color: linksColor || "white",
                      }}
                    />
                  )}
                  <p style={{ 
                    margin: 0, 
                    fontWeight: "bold", 
                    color: linksColor || "white",
                    fontFamily: font
                  }}>
                    {link.name || platformName}
                  </p>
                </div>
                <a
                  href={normalizeUrl(link.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackStreamingClick(platformName, link.url)}
                  style={{
                    padding: "8px 16px",
                    fontSize: "14px",
                    backgroundColor: releasePage.linksColor || linksColor,
                    color: "white",
                    borderRadius: "5px",
                    textDecoration: "none",
                    fontWeight: "bold"
                  }}
                >
                  {buttonText}
                </a>
              </div>
            );
          });

  const isEpk = releasePage.pageType === "epk";
  const linkRowsEl = renderLinkRows(releasePage.links || []);
  // EPK music comes from the artist profile (like the Link in Bio) plus custom links
  const musicLinks = isEpk ? epkMusicLinks(user, releasePage.links || []) : [];

  return (
    <div
      style={{
        textAlign: "center",
        minHeight: "100vh",
        padding: "5% 0",
        color: textColor || "white",
        backgroundColor: "transparent",
        fontFamily: font,
      }}
    >
      {/* desktop only: scan to open this page on a phone (this address, so custom domains work too) */}
      {!isEpk && typeof window !== "undefined" && <ViewOnMobileQR url={window.location.origin + window.location.pathname} />}
      {user?.metaPixelId && (
        <MetaPixel
          pixelId={user.metaPixelId}
          contentName={(isEpk ? `${releasePage.name} EPK` : releasePage.name) || "Release"}
          contentType="release_page"
        />
      )}
      <div>
        {isEpk ? (
          <EpkTemplate
            page={releasePage}
            textColor={textColor || "white"}
            linksColor={releasePage.linksColor || linksColor || "#2563eb"}
            cardColor={bgColor || "rgba(255, 255, 255, 0.1)"}
            font={font}
            musicLinks={musicLinks}
            fallbackImage={fallbackImageUrl}
          />
        ) : (
        <>
        {/* Image */}
        <img
          src={releasePage.image || fallbackImageUrl}
          onError={(e) => (e.currentTarget.src = fallbackImageUrl)}
          style={{
            borderRadius: "15px",
            width: "200px",
            height: "auto",
            display: "inline",
            marginBottom: "10px",
          }}
          alt="Release Cover"
        />

        {/* Name and Description */}
        <p style={{ margin: "8px 0 4px", fontFamily: font, color: textColor || "white" }}>{releasePage.name}</p>
        <p style={{ margin: "0 0 8px", fontFamily: font, color: textColor || "white" }}>{releasePage.description}</p>

        {/* Links */}
        <div
          className="responsive-container"
          style={{
            margin: "0 auto",
            textAlign: "center",
            marginTop: "8px",
            fontFamily: font,
          }}
        >
       
          {featuredVideoEl}

          {linkRowsEl}
        </div>
        </>
        )}

        {/* Merch Section */}
        {renderMerchSection()}

        {/* User Social Icons */}
        <div
          style={{
            marginTop: "50px",
            display: "inline-flex",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: "15px",
            backgroundColor: releasePage?.bgColor || "rgba(255,255,255,0.1)",
            borderRadius: "50px",
            padding: "12px 24px",
          }}
          onClick={(e) => {
            const a = (e.target as Element).closest('a');
            if (a?.href) trackLinkClick(new URL(a.href).hostname.replace(/^www\./, ''), a.href, 'social');
          }}
        >
          {instagram && (
            <a href={`https://instagram.com/${user.instagram}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faInstagram} style={{ fontSize: "24px", color: PLATFORM_COLORS.instagram }} />
            </a>
          )}
          {twitter && (
            <a href={`https://twitter.com/${user.twitter}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faTwitter} style={{ fontSize: "24px", color: PLATFORM_COLORS.twitter }} />
            </a>
          )}
          {facebook && (
            <a href={normalizeUrl(user.facebook)} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faFacebook} style={{ fontSize: "24px", color: PLATFORM_COLORS.facebook }} />
            </a>
          )}
          {linkedin && (
            <a href={`https://linkedin.com/${user.linkedin}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faLinkedin} style={{ fontSize: "24px", color: PLATFORM_COLORS.linkedin }} />
            </a>
          )}
          {telegram && (
            <a href={`https://t.me/${user.telegram}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faTelegram} style={{ fontSize: "24px", color: PLATFORM_COLORS.telegram }} />
            </a>
          )}
          {github && (
            <a href={`https://github.com/${user.github}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faGithub} style={{ fontSize: "24px", color: textColor || "white" }} />
            </a>
          )}
          {tiktok && (
            <a href={`https://tiktok.com/@${user.tiktok}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faTiktok} style={{ fontSize: "24px", color: PLATFORM_COLORS.tiktok }} />
            </a>
          )}
          {youtube && (   
            <a href={`https://youtube.com/${user.youtube}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faYoutube} style={{ fontSize: "24px", color: PLATFORM_COLORS.youtube }} />
            </a>
          )}
          {youtubeMusic && (
            <a href={`https://music.youtube.com/${user.youtubeMusic}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faYoutubeSquare} style={{ fontSize: "24px", color: PLATFORM_COLORS.youtubeMusic }} />
            </a>
          )}
          {user.spotify && (
            <a href={"https://open.spotify.com/artist/" + user.spotify} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faSpotify} style={{ fontSize: "24px", color: PLATFORM_COLORS.spotify }} />
            </a>
          )}
          {user.appleMusic && (
            <a href={"https://music.apple.com/artist/" + user.appleMusic} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faApple} style={{ fontSize: "24px", color: PLATFORM_COLORS.appleMusic }} />
            </a>
          )}
          {amazonMusic && (
            <a href={`https://music.amazon.com/${user.amazonMusic}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faAmazon} style={{ fontSize: "24px", color: PLATFORM_COLORS.amazonMusic }} />
            </a>
          )}
          {soundcloud && (
            <a href={`https://soundcloud.com/${user.soundcloud}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faSoundcloud} style={{ fontSize: "24px", color: PLATFORM_COLORS.soundcloud }} />
            </a>
          )}
          {pandora && (
            <a href={`https://pandora.com/${user.pandora}`} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/pandora.png" alt="Pandora" style={{ width: 24, height: 24, objectFit: "contain" }} />
            </a>
          )}
          {tidal && (
            <a href={`https://tidal.com/artist/${user.tidal}`} target="_blank" rel="noopener noreferrer">
               <img
              src="/tidal.png"
              alt="Tidal"
              style={{
                width: 24,
                height: 20,
                margin: "0 auto",
                borderRadius:"15%",
                backgroundColor: "white"
              }}
            />
            </a>
          )}
          {deezer && (
            <a href={`https://deezer.com/${user.deezer}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faDeezer} style={{ fontSize: "24px", color: PLATFORM_COLORS.deezer }} />
            </a>
          )}
          {bandcamp && (
            <a href={normalizeUrl(user.bandcamp)} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faBandcamp} style={{ fontSize: "24px", color: PLATFORM_COLORS.bandcamp }} />
            </a>
          )}  
          {user?.muso && (
            <a href={normalizeUrl(user.muso)} target="_blank" rel="noopener noreferrer" title="Muso" style={{ display: "inline-flex", alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/muso.png" alt="Muso" style={{ width: 24, height: 24, objectFit: "contain", borderRadius: "20%" }} />
            </a>
          )}
          {user && (Object.keys(BEAT_STORES) as BeatStore[]).map((k) => user[k] ? (
            <a key={k} href={normalizeUrl(user[k])} target="_blank" rel="noopener noreferrer" title={BEAT_STORES[k].name} style={{ display: "inline-flex", alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={BEAT_STORES[k].icon} alt={BEAT_STORES[k].name} style={{ width: 24, height: 24, objectFit: "contain" }} />
            </a>
          ) : null)}
          {soundxyz && (  
            <a href={`https://sound.xyz/${user.soundxyz}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faWebAwesome} style={{ fontSize: "24px", color: textColor || "white" }} />
            </a>
          )}
          {patreon && (
            <a href={`https://patreon.com/${user.patreon}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faPatreon} style={{ fontSize: "24px", color: PLATFORM_COLORS.patreon }} />
            </a>
          )}
          {substack && (
            <a href={`https://substack.com/${user.substack}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faWebflow} style={{ fontSize: "24px", color: PLATFORM_COLORS.substack }} />
            </a>
          )}
          {etsy && (
            <a href={`https://etsy.com/${user.etsy}`} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faEtsy} style={{ fontSize: "24px", color: PLATFORM_COLORS.etsy }} />
            </a>
          )}
          {website && (
            <a href={normalizeUrl(user.website)} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faGlobe} style={{ fontSize: "24px", color: textColor || "white" }} />
            </a>
          )}
        </div>

        {/* ── Newsletter signup ── */}
        {releasePage?.newsletterEnabled && !user?.newsletterFull && (
          <div className="mt-8 px-4">
            <NewsletterSignup
              username={userName}
              source="release_page"
              fields={releasePage.newsletterFields}
              textColor={textColor}
              linksColor={linksColor}
              style={user?.newsletterStyle}
            />
          </div>
        )}

        {/* ── Brand logo (premium users) ── */}
        {user?.hasAccess && releasePage?.brandLogoUrl && (
          <div className="mt-12 flex justify-center">
            {user?.website ? (
              <a
                href={normalizeUrl(user.website)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src={releasePage.brandLogoUrl}
                  alt="Brand logo"
                  style={{ maxHeight: "30px", maxWidth: "30px", objectFit: "contain", cursor: "pointer" }}
                />
              </a>
            ) : (
              <img
                src={releasePage.brandLogoUrl}
                alt="Brand logo"
                style={{ maxHeight: "30px", maxWidth: "30px", objectFit: "contain" }}
              />
            )}
          </div>
        )}

        {alert && <div className="alert mt-10 w-1/2 m-auto">{alert}</div>}
      </div>

      {/* RESPONSIVE STYLES AT THE BOTTOM */}
  <style jsx global>{`
    .responsive-container {
      width: 35%;
    }

    .responsive-link {
      width: 100%;
    }

    .merch-grid {
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    }

    @media (max-width: 768px) {
      .responsive-container {
        width: 80% !important;
      }

      .responsive-link {
        width: 100%;
      }

      .merch-grid {
        grid-template-columns: 1fr 1fr !important;
      }
    }
  `}</style>
    </div>
  );
};

export default ReleasePageView;