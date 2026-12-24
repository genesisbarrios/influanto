"use client"
/* eslint-disable */
import { getVideoEmbedUrl } from "@/libs/videoEmbed";
import React, { useEffect, useState } from 'react';
import apiClient from "@/libs/api";
import MetaPixel, { trackLinkClick, trackStreamingClick, trackMerchClick } from "@/components/MetaPixel";
import ButtonSupport from "@/components/ButtonSupport";
import ButtonEdit from "@/components/ButtonEdit";
import NewsletterSignup from "@/components/NewsletterSignup";
import AutoplayPlayer from "@/components/AutoplayPlayer";
import { loadFont } from "@/libs/fonts";
import ViewOnMobileQR from "@/components/ViewOnMobileQR";
import * as HeroPatterns from 'hero-patterns';
import { faInstagram, faFacebook, faTelegram, faTiktok, faSoundcloud, faLinkedin, faApple, faAmazon, faEtsy, faYoutube, faPatreon, faGithub, faWebAwesome, faWebflow, faTwitter, faSpotify, faBandcamp, faDeezer, faYoutubeSquare, faSquareYoutube } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGlobe, faLocation, faEnvelope, faBoxOpen } from "@fortawesome/free-solid-svg-icons";

import config from "@/config";
import { getSEOTags } from "@/libs/seo";
import { normalizeUrl, keepOnCustomDomain, BEAT_STORES, BeatStore } from "@/libs/urls";
const fallbackImageUrl = "https://images.pexels.com/photos/399772/pexels-photo-399772.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1";
import { PLATFORM_COLORS } from "@/libs/platformColors";
import { useRouter } from 'next/navigation'; 
import { usePathname, useSearchParams } from 'next/navigation'
import { isAppHost } from '@/libs/customDomains'

// Background patterns are rendered via the shared hero-patterns library (see
// HeroPatterns import) so the saved patternId matches the dashboard picker.

// `username` comes from the server route; on a custom domain the browser path is just "/"
const LinkInBioPage =  ({ username }: { username?: string }) => {
  const router = useRouter();
  const [user, setUser] = useState<any>();
  const [userName, setUserName] = useState("");
  // Served on the artist's own domain? (Set after mount so server and client
  // render the same links first.)
  const [onCustomDomain, setOnCustomDomain] = useState(false);
  useEffect(() => { setOnCustomDomain(!isAppHost(window.location.hostname.toLowerCase())); }, []);
  const [displayEmail, setDisplayEmail] = useState<Boolean>();
  const [bgColor, setBgColor] = useState("");
  const [textColor, setTextColor]  = useState("");
  const [linksColor, setLinksColor] = useState("");
  const [autoplayUrl, setAutoplayUrl] = useState("");
  const [links, setLinks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [alert, setAlertt] = useState("");
  
  // Premium styling states
  const [cardBgColor, setCardBgColor] = useState("");
  const [font, setFont] = useState("");
  useEffect(() => { loadFont(font); }, [font]);
  const [bgImage, setBgImage] = useState("");
  
  // Add missing states for merch functionality
  const [linkInBio, setLinkInBio] = useState<any>(null);
  const [availableProducts, setAvailableProducts] = useState<any[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  
  const pathname = usePathname()
  const searchParams = useSearchParams()

// Page-level <meta>/<title> tags are set server-side via generateMetadata in
// page.tsx (needed for share-preview crawlers, which don't execute this JS).
// This effect only keeps author/keywords tags in sync for in-browser use.
useEffect(() => {
  if (user && userName) {
    // Update author
    let author = document.querySelector('meta[name="author"]');
    if (!author) {
      author = document.createElement('meta');
      author.setAttribute('name', 'author');
      document.head.appendChild(author);
    }
    author.setAttribute('content', user.name || userName);
    
    // Update keywords
    let keywords = document.querySelector('meta[name="keywords"]');
    if (!keywords) {
      keywords = document.createElement('meta');
      keywords.setAttribute('name', 'keywords');
      document.head.appendChild(keywords);
    }
    keywords.setAttribute('content', `${user.name || userName}, links, social media, influencer, ${userName}`);
  }
}, [user, userName]); // Dependencies: user and userName

  useEffect(() => {
    const url = `${pathname}`
    //console.log(url);
    setUserName(username || url.split("/")[1]);
    //console.log(userName);
  }, [pathname, searchParams, userName, username])

  // Add function to fetch products
  const fetchAvailableProducts = async () => {
    if (!user?.id) return;
    
    //console.log('🔍 Starting fetch for public page...');
    //console.log('🔍 User ID:', user.id);
    
    setIsLoadingProducts(true);
    try {
      const url = `/api/products/${user.id}`;
      //console.log('📞 Fetching:', url);
      
      const response = await fetch(url);
      
      //console.log('📡 Response status:', response.status);
      //console.log('📡 Response ok:', response.ok);
      
      if (response.ok) {
        const data = await response.json();
        setAvailableProducts(Array.isArray(data) ? data : (data.products ?? []));
      } else {
        const errorText = await response.text();
        console.error('❌ Error response:', errorText);
      }
    } catch (error) {
      console.error('❌ Network error:', error);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const getUser = async () => {
    if(userName){
        try {
        const response = await apiClient.get(`/linkinbio/${userName}`);
        const data = response.data;

        //console.log('🔍 API Response:', data);
        setUser(data.user);
        setBgColor(data.linkInBio?.backgroundColor);
        setTextColor(data.linkInBio?.textColor);
        setLinksColor(data.linkInBio?.linksColor);
        setAutoplayUrl(data.linkInBio?.autoplayUrl || "");
        // A user who hasn't set up Link in Bio yet has no linkInBio row, so links is missing
        setLinks(Array.isArray(data.linkInBio?.links) ? data.linkInBio.links : []);
        
        // Set premium styling options
        setCardBgColor(data.linkInBio?.cardBgColor);
        setFont(data.linkInBio?.font);
        setBgImage(data.linkInBio?.bgImage);
        
        // Set linkInBio data for merch section
        setLinkInBio(data.linkInBio);
        
        // Set selected products if they exist
        if (data.linkInBio?.selectedProducts && Array.isArray(data.linkInBio.selectedProducts)) {
          //console.log('🔍 Setting selected products:', data.linkInBio.selectedProducts);
          setSelectedProductIds(data.linkInBio.selectedProducts);
        }
        
        console.log('🔍 LinkInBio data:', data.linkInBio);
        } catch (e) {
        //console.error(e?.message);
        setAlertt(e?.message);
        } 
    }
  }
  
  function isYouTubeLinkCheck(url: string): boolean {
    const youtubeRegex = /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com|youtu\.be)\/.+$/i;
    return youtubeRegex.test(url);
  }

  // Function to get the YouTube video ID
  function getYouTubeVideoId(url: string): string | null {
    const match = url.match(/(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
  }

  useEffect(() => {
    getUser();
  }, []);

  useEffect(() => {
   if(!user){
    getUser();
   }else{
    //console.log("user:");
    //console.log(links);
   }
  }, [user, userName, bgColor, textColor, linksColor, links]);

  // Add useEffect to fetch products when we have user data and selected products
  useEffect(() => {
    if (user?.id && user?.printifyShopId && linkInBio?.selectedProducts?.length > 0) {
      console.log('🔍 Fetching products for public page...');
      fetchAvailableProducts();
    }
  }, [user?.id, user?.printifyShopId, linkInBio?.selectedProducts]);

  // Track page visit once user data is loaded
  useEffect(() => {
    if (user && userName) {
      fetch('/api/analytics/linkinbio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: userName }),
      }).catch(() => {});
    }
  }, [user?.id]);
  
  useEffect(() => {
    // Apply background color
    if (document && bgColor) {
      document.body.style.backgroundColor = bgColor;
    }
    
    // Apply pattern if bgMode is 'pattern'. Use the hero-patterns library — the
    // same source the dashboard picker uses — so the saved patternId renders
    // identically here (a hardcoded list got out of sync with the picker).
    if (linkInBio?.bgMode === 'pattern') {
      const HP = HeroPatterns as Record<string, (color: string, opacity: number) => string>;
      const patternId: string = linkInBio?.patternId || Object.keys(HP)[0];
      const fn = HP[patternId];
      document.body.style.backgroundImage = fn
        ? fn(linkInBio?.patternFg || '#000000', linkInBio?.patternOpacity ?? 0.5)
        : 'none';
      document.body.style.backgroundColor = linkInBio?.patternBg || '#ffffff';
      document.body.style.backgroundSize = '';
      document.body.style.backgroundPosition = '';
    }
    // Apply custom uploaded background
    else if (linkInBio?.bgMode === 'upload' && linkInBio?.bgImageCustom) {
      document.body.style.backgroundImage = `url('${linkInBio.bgImageCustom}')`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundRepeat = 'no-repeat';
      document.body.style.backgroundAttachment = 'fixed';
    }
    // Apply regular background image
    else if (bgImage) {
      document.body.style.backgroundImage = `url(${bgImage})`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundRepeat = 'no-repeat';
      document.body.style.backgroundAttachment = 'fixed';
    } else {
      document.body.style.backgroundImage = 'none';
    }
    
    // Apply font
    if (font) {
      document.documentElement.style.setProperty('--page-font', font);
      document.body.style.fontFamily = font;
    }
    
    return () => {
      // Cleanup on unmount
      document.body.style.backgroundColor = "";
      document.body.style.backgroundImage = "";
      document.body.style.backgroundSize = "";
      document.body.style.backgroundPosition = "";
      document.body.style.backgroundRepeat = "";
      document.body.style.backgroundAttachment = "";
      document.body.style.fontFamily = "";
      document.documentElement.style.removeProperty('--page-font');
    };
  }, [bgColor, bgImage, font, linkInBio?.bgMode, linkInBio?.patternId, linkInBio?.patternFg, linkInBio?.patternBg, linkInBio?.patternOpacity, linkInBio?.bgImageCustom]);
  
   // Check if user data is not yet loaded
  if (!user) {
    return <div className="m-5 text-center">Loading...</div>;
  }else if (user){

  const printifyMerchItems = (user?.printifyShopId ? (linkInBio?.selectedProducts || []) : [])
    .map((productId: string) => {
      const product = availableProducts.find(p => p.id === productId);
      if (!product) return null;
      return { key: productId, url: product.url || '#', title: product.title, images: product.images, variants: product.variants, isCustom: false };
    })
    .filter(Boolean);
  const customMerchItems = (linkInBio?.customMerchLinks || [])
    .filter((l: any) => l?.url)
    .map((l: any, i: number) => ({ key: `custom-${i}`, url: l.url, title: l.name || 'Merch', images: l.image ? [l.image] : [], variants: [], isCustom: true }));
  const merchItems = [...printifyMerchItems, ...customMerchItems];

return (
 <>
  {autoplayUrl && <AutoplayPlayer url={autoplayUrl} accentColor={linksColor || undefined} />}
  {user?.metaPixelId && (
    <MetaPixel
      pixelId={user.metaPixelId}
      contentName={user.name || userName}
      contentType="link_in_bio"
    />
  )}
  {userName && <ViewOnMobileQR url={`https://influanto.com/${userName}`} />}
  {/* Main container with proper spacing for mobile */}
  <div style={{
    minHeight: "100vh",
    paddingBottom: user.hasAccess ? "20px" : "80px", // Extra padding when logo is present
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start"
  }}>
    <div 
      className="p-6 shadow rounded-lg w-[84%] max-w-[84%] md:w-[50%] md:max-w-[50%] lg:w-[40%] lg:max-w-[40%]"
      style={{
        margin: "0 auto", 
        textAlign: "center", 
        marginTop: "5%", 
        marginBottom: "5%", 
        color: textColor || "#333333",
        backgroundColor: cardBgColor || 'white', // Apply card background color
        fontFamily: font || 'inherit' // Apply font to the card
      }}
    > 
      <div style={{
        margin:"0 auto", 
        textAlign:"center", 
        color: textColor || "#333333",
        fontFamily: font || 'inherit'
      }}>
        <img 
          src={user.image || fallbackImageUrl} 
          onError={(e) => e.currentTarget.src = fallbackImageUrl} 
          style={{ 
            borderRadius: '50%', 
            width:"100px", 
            height:"100px", 
            display:"inline", 
            marginBottom:"2%" 
          }} 
          alt="Avatar" 
        />
                
        <p style={{ fontFamily: font || 'inherit', color: textColor || "#333333" }}>{user.name}</p>

        <p className="text-[0.74375rem] leading-[1.0625rem] sm:text-[0.85rem] sm:leading-[1.275rem]" style={{ fontFamily: font || 'inherit', color: textColor || "#333333" }}>{user.bio}</p>

        {(user.location || user.website) && (
          <p className="flex flex-wrap items-center justify-center" style={{ gap: "10px", fontFamily: font || 'inherit', color: textColor || "#333333" }}>
            {user.location && <span><FontAwesomeIcon icon={faLocation} color={linksColor} className='mr-2'/>{user.location}</span>}
            {user.website && <a href={normalizeUrl(user.website)} target="_blank" style={{ color: textColor || "#333333" }}><FontAwesomeIcon icon={faGlobe} color={linksColor} /> Website</a>}
          </p>
        )}

        {user.epkUrl && (
          <p className="flex flex-wrap items-center justify-center gap-x-4" style={{ marginBottom:"2%", fontFamily: font || 'inherit', color: textColor || "#333333" }}>
            {user.epkUrl && <a href={user.epkUrl} target="_blank" style={{ color: textColor || "#333333" }}>📄 {user.epkLabel || "EPK"}</a>}
          </p>
        )}

        {/* Social media links */}
        {["instagram", "tiktok", "twitter", "facebook", "youtube", "telegram", "linkedin", "github", "patreon", "substack"].some(k => user[k]) && (
          <h3 className="mt-5" style={{ fontFamily: font || 'inherit', color: textColor || "#333333" }}>Follow</h3>
        )}
        <div
          style={{ fontFamily: font || 'inherit', color: textColor || "#333333" }}
          onClick={(e) => {
            const a = (e.target as Element).closest('a');
            if (a?.href) trackLinkClick(new URL(a.href).hostname.replace(/^www\./, ''), a.href, 'social');
          }}
        >
          {user.instagram && <a href={"https://instagram.com/" + user.instagram } target="_blank" style={{marginRight:"10px", color:PLATFORM_COLORS.instagram}}><FontAwesomeIcon icon={faInstagram} /></a>}
          {user.tiktok && <a href={"https://tiktok.com/@" + user.tiktok } target="_blank" style={{marginRight:"10px", color:PLATFORM_COLORS.tiktok}}><FontAwesomeIcon icon={faTiktok} /></a>}
          {user.twitter && <a href={"https://twitter.com/" + user.twitter } target="_blank" style={{marginRight:"10px", color:PLATFORM_COLORS.twitter}}><FontAwesomeIcon icon={faTwitter} /></a>}
          {user.facebook && <a href={normalizeUrl(user.facebook)} target="_blank" style={{marginRight:"10px", color:PLATFORM_COLORS.facebook}}><FontAwesomeIcon icon={faFacebook} /></a>}
          {user.youtube && <a href={"https://youtube.com/" + user.youtube } target="_blank" style={{marginRight:"10px", color:PLATFORM_COLORS.youtube}}><FontAwesomeIcon icon={faYoutube} /></a>}
          {user.telegram && <a href={"https://t.me/" + user.telegram } target="_blank" style={{marginRight:"10px", color:PLATFORM_COLORS.telegram}}><FontAwesomeIcon icon={faTelegram} /></a>}
          {user.linkedin && <a href={"https://linkedin.com/" + user.linkedin } target="_blank" style={{marginRight:"10px", color:PLATFORM_COLORS.linkedin}}><FontAwesomeIcon icon={faLinkedin} /></a>}
          {user.github && <a href={"https://github.com/" + user.github } target="_blank" style={{marginRight:"10px"}}><FontAwesomeIcon icon={faGithub} /></a>}
           {user.patreon && (
            <a href={"https://patreon.com/" + user.patreon } target="_blank" style={{marginRight:"10px", textDecoration: 'none'}}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '1em',
                height: '1em',
                verticalAlign: '-0.125em',
                borderRadius: '50%',
                backgroundColor: '#fff',
                boxSizing: 'border-box'
              }}>
                <FontAwesomeIcon icon={faPatreon} color="black" style={{ fontSize: '0.6em' }} />
              </span>
            </a>
          )}
          {user.substack && <a href={"https://substack.com/" + user.substack } target="_blank" style={{display:"inline-block"}}><img src="/substack.png" width={16}/></a>}
          {displayEmail && <a href={`mailto:${user.email}`} style={{ color: textColor || "#333333" }}><FontAwesomeIcon icon={faEnvelope} color="grey" /></a>}
        </div>

        {/* Music platforms */}
        {(["spotify", "appleMusic", "tidal", "youtubeMusic", "amazonMusic", "soundcloud", "deezer", "pandora", "bandcamp", "muso", "soundxyz", ...Object.keys(BEAT_STORES)].some(k => user[k])) && <h3 className="mt-5" style={{ fontFamily: font || 'inherit', color: textColor || "#333333" }}>Listen</h3>}
        <div
          className="text-base flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
          style={{ fontFamily: font || 'inherit', color: textColor || "#333333", marginBottom:"28px" }}
          onClick={(e) => {
            const a = (e.target as Element).closest('a');
            if (a?.href) {
              const platform = new URL(a.href).hostname.replace(/^www\./, '').split('.')[0];
              trackStreamingClick(platform, a.href);
            }
          }}
        >
          {user.spotify && <a href={"https://open.spotify.com/artist/" + user.spotify } target="_blank" style={{color:PLATFORM_COLORS.spotify}}><FontAwesomeIcon icon={faSpotify} /></a>}
          {user.appleMusic && <a href={"https://music.apple.com/artist/" + user.appleMusic } target="_blank" style={{color:PLATFORM_COLORS.appleMusic}}><FontAwesomeIcon icon={faApple} /></a>}
          {user.tidal && (
            <a href={"https://tidal.com/artist/" + user.tidal} target="_blank" style={{textDecoration: 'none', display: "inline-flex", alignItems: "center"}}>
              <span style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "1em",
                height: "1em",
                borderRadius: "50%",
                backgroundColor: "#fff",
                boxSizing: "border-box",
                overflow: "hidden",
                padding: 2,
              }}>
                <img
                  src="/tidal.png"
                  alt="Tidal"
                  style={{
                    display: "block",
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                  }}
                />
              </span>
            </a>
          )}
          {user.youtubeMusic && <a href={"https://music.youtube.com/channel/" + user.youtubeMusic } target="_blank" style={{color:PLATFORM_COLORS.youtubeMusic}}><FontAwesomeIcon icon={faSquareYoutube} /></a>}
          {user.amazonMusic && <a href={"https://music.amazon.com/" + user.amazonMusic } target="_blank" style={{color:PLATFORM_COLORS.amazonMusic}}><FontAwesomeIcon icon={faAmazon} /></a>}
          {user.soundcloud && <a href={"https://soundcloud.com/" + user.soundcloud } target="_blank" style={{color:PLATFORM_COLORS.soundcloud}}><FontAwesomeIcon icon={faSoundcloud} /></a>}
          {user.deezer && <a href={"https://deezer.com/" + user.deezer } target="_blank" style={{color:PLATFORM_COLORS.deezer}}><FontAwesomeIcon icon={faDeezer} /></a>}
          {user.pandora && <a href={"https://pandora.com/" + user.pandora } target="_blank" style={{color:"darkblue", display:"inline-flex", alignItems:"center"}}><img src="/pandora.png" style={{width:"1em", height:"1em", objectFit:"contain"}}/></a>}
          {user.bandcamp && <a href={normalizeUrl(user.bandcamp)} target="_blank" style={{color:PLATFORM_COLORS.bandcamp}}><FontAwesomeIcon icon={faBandcamp} /></a>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {user.muso && <a href={normalizeUrl(user.muso)} target="_blank" rel="noopener noreferrer" title="Muso" style={{display:"inline-flex", alignItems:"center"}}><img src="/muso.png" alt="Muso" style={{width:"1em", height:"1em", objectFit:"contain", borderRadius:"20%"}}/></a>}
          {(Object.keys(BEAT_STORES) as BeatStore[]).map((k) => user[k] ? (
            <a key={k} href={normalizeUrl(user[k])} target="_blank" rel="noopener noreferrer" title={BEAT_STORES[k].name} style={{display:"inline-flex", alignItems:"center"}}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={BEAT_STORES[k].icon} alt={BEAT_STORES[k].name} style={{width:"1em", height:"1em", objectFit:"contain"}} />
            </a>
          ) : null)}
          {user.soundxyz && <a href={"https://sound.xyz/" + user.soundxyz } target="_blank" style={{display:"inline-flex", alignItems:"center"}}><img src="/soundxyz.png" style={{width:"1em", height:"1em", objectFit:"contain"}}/></a>}
        </div>

        {/* Custom links */}
        {links.map((link, index) => 
          link.url && (
            <div 
              key={index} 
              data-reveal
              className="p-2 border rounded-lg mb-2 hover-lift" 
              style={{
                ["--reveal-delay" as any]: `${Math.min(index, 8) * 60}ms`,
                borderRadius: '12px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                backgroundColor: cardBgColor || 'transparent', // Apply card background to links
                fontFamily: font || 'inherit'
              }}
            >
              {isYouTubeLinkCheck(link.url) && link.displayVideo && getVideoEmbedUrl(link.url) ? (
                <iframe
                    width="100%"
                    height="315"
                    style={{ maxWidth: '100%', borderRadius: '12px' }}
                    src={`${getVideoEmbedUrl(link.url)}${getVideoEmbedUrl(link.url)!.includes("?") ? "&" : "?"}enablejsapi=1`}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                ></iframe>
            ) : (
              <>
                {link.image && <img src={link.image} alt="Link Image" style={{borderRadius: '50%', width: '30px', height: '30px', marginRight: '10px'}} />}
                <a
                  href={keepOnCustomDomain(normalizeUrl(link.url), onCustomDomain)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackLinkClick(link.name, link.url)}
                  style={{
                    color: linksColor,
                    fontFamily: font || 'inherit'
                  }}
                >
                  {link.name}
                </a>
              </>
            )}
            </div>
          )
        )}

      
      {/* MERCH SECTION */}
      {((user?.printifyShopId && linkInBio?.selectedProducts?.length > 0) || customMerchItems.length > 0) && (
        <div className="mt-6 mb-4">
          <hr style={{margin: "5% 0"}}></hr>
          <h3 className="text-lg font-semibold mb-3 text-center" style={{
            color: textColor,
            fontFamily: font || 'inherit'
          }}>
            Merch
          </h3>

          {isLoadingProducts && user?.printifyShopId && linkInBio?.selectedProducts?.length > 0 ? (
            <div className="text-center py-8" style={{
              fontFamily: font || 'inherit'
            }}>
              <div className="animate-pulse">
                <div className="h-32 bg-gray-200 rounded-lg mb-2"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
              </div>
              <p className="mt-4 text-gray-600">Loading products...</p>
            </div>
          ) : (
            <div style={{ 
              width: "100%",
              overflow: "hidden"
            }}>
              {/* Responsive Grid Container — 2 per row on mobile, 3 on desktop */}
              <div
                className={`grid gap-3 w-full justify-items-center ${merchItems.length === 1 ? "grid-cols-1" : "grid-cols-2 md:grid-cols-3"}`}
                style={{ padding: "0 4px" }}
              >
                {merchItems.map((product: any) => (
                    <a
                      key={product.key}
                      href={product.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackMerchClick(product.title, product.url)}
                      style={{
                        display: 'block',
                        padding: '8px',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.2)',
                        backgroundColor: cardBgColor || 'rgba(255,255,255,0.1)',
                        textDecoration: 'none',
                        width: '100%',
                        maxWidth: merchItems.length === 1
                          ? "200px" // Single item: max 200px width
                          : merchItems.length === 2
                          ? "180px" // Two items: max 180px each
                          : "160px", // Multiple items: max 160px each
                        minWidth: "140px",
                        boxSizing: 'border-box',
                        transition: 'transform 0.2s ease',
                        cursor: 'pointer'
                      }}
                      className="hover:scale-105"
                    >
                      {/* Product Image */}
                      <div style={{
                        width: "100%",
                        height: merchItems.length === 1 ? "120px" : "80px", // Larger image for single item
                        borderRadius: "6px",
                        overflow: "hidden",
                        backgroundColor: "#f0f0f0",
                        marginBottom: "6px"
                      }}>
                        {product.images && product.images.length > 0 && product.images[0] ? (
                          <img
                            src={product.images[0]}
                            alt={product.title}
                            referrerPolicy="no-referrer"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover"
                            }}
                            onError={(e) => {
                              console.log('❌ Image failed to load:', product.images[0]);
                              e.currentTarget.src = `https://via.placeholder.com/160x80/4ecdc4/ffffff?text=${encodeURIComponent(product.title?.substring(0, 1) || 'P')}`;
                            }}
                          />
                        ) : (
                          <div style={{
                            width: "100%",
                            height: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "linear-gradient(45deg, #e3f2fd, #f3e5f5)"
                          }}>
                            <span style={{ color: "#999", fontSize: "16px" }}><FontAwesomeIcon icon={faBoxOpen} /></span>
                          </div>
                        )}
                      </div>

                      {/* Product Info */}
                      <div>
                        <div style={{
                          fontSize: merchItems.length === 1 ? "14px" : "12px", // Larger text for single item
                          fontWeight: "500",
                          marginBottom: "4px",
                          color: textColor,
                          fontFamily: font || 'inherit',
                          lineHeight: '1.2',
                          height: merchItems.length === 1 ? "auto" : "2.4em", // Auto height for single item
                          overflow: 'hidden',
                          wordWrap: 'break-word',
                          textAlign: 'center'
                        }}>
                          {merchItems.length === 1
                            ? product.title || 'Product' // Show full title for single item
                            : product.title && product.title.length > 20
                            ? `${product.title.substring(0, 20)}...`
                            : product.title || 'Product'
                          }
                        </div>
                        {!product.isCustom && (
                          <div style={{
                            fontSize: merchItems.length === 1 ? "16px" : "12px", // Larger price for single item
                            fontWeight: "bold",
                            textAlign: "center",
                            color: linksColor,
                            fontFamily: font || 'inherit'
                          }}>
                            ${product.variants?.[0]?.price || product.price || 'N/A'}
                          </div>
                        )}
                      </div>
                    </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

        {/* ── Newsletter signup (above the brand / Influanto logo) ── */}
        {linkInBio?.newsletterEnabled && !user?.newsletterFull && (
          <div className="mt-8 px-4">
            <NewsletterSignup
              username={userName}
              source="link_in_bio"
              fields={linkInBio.newsletterFields}
              textColor={textColor}
              linksColor={linksColor}
              style={user?.newsletterStyle}
            />
          </div>
        )}

        {/* ── Brand logo (premium users) ── */}
        {user?.hasAccess && linkInBio?.brandLogoUrl && (
          <div className="mt-12 flex justify-center" style={{ fontFamily: font || 'inherit' }}>
            {user?.website ? (
              <a
                href={normalizeUrl(user.website)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src={linkInBio.brandLogoUrl}
                  alt="Brand logo"
                  style={{ maxHeight: "30px", maxWidth: "30px", objectFit: "contain", cursor: "pointer" }}
                />
              </a>
            ) : (
              <img
                src={linkInBio.brandLogoUrl}
                alt="Brand logo"
                style={{ maxHeight: "30px", maxWidth: "30px", objectFit: "contain" }}
              />
            )}
          </div>
        )}

        {alert && <div className="alert mt-10 w-1/2 m-auto" style={{ fontFamily: font || 'inherit' }}>{alert}</div>}
        <br></br>
      </div>
    </div>
  </div>

  {/* Fixed Influanto badge — only for free users */}
  {!user.hasAccess && (
    <div style={{ 
      position: "fixed",
      bottom: "20px",
      left: "50%",
      transform: "translateX(-50%)",
      textAlign: "center",
      zIndex: 1000,
    }}>
      <a href="https://influanto.com" target="_blank" rel="noopener noreferrer">
        <img 
          src="/icon.png" 
          alt="Influanto" 
          style={{ 
            width: "28px", 
            height: "28px", 
            display: "inline-block",
            borderRadius: "50%" 
          }} 
        />
      </a>
    </div>
  )}
</>
);
  }
}

export default LinkInBioPage;