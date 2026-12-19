"use client"

import React, { useEffect, useState } from 'react';
import apiClient from "@/libs/api";
import { useSession, signOut } from "next-auth/react";
import posthog from "posthog-js";
import ButtonSupport from "@/components/ButtonSupport";
import ButtonEdit from "@/components/ButtonEdit";
import { faInstagram, faFacebook, faTelegram, faTiktok, faSoundcloud, faLinkedin, faApple, faAmazon, faDiscord, faEtsy, faYoutube, faPatreon, faGithub, faWebAwesome, faWebflow, faTwitter, faSpotify, faBandcamp, faDeezer, faYoutubeSquare, faSquareYoutube, faBluesky } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faGlobe,
  faLocation,
  faEnvelope,
  faPalette,
  faCreditCard,
  faPlug,
  faCheck,
  faXmark,
  faPen,
  faBullhorn,
  faCircleCheck,
  faClock,
  faRotate,
  faHand,
  faCopy,
  faUser,
} from "@fortawesome/free-solid-svg-icons";

import ButtonCheckout from "@/components/ButtonCheckout";
import config from "@/config";
import PrintifyIntegration from "@/components/PrintifyIntegration";
import AnalyticsDashboard from "@/components/AnalyticsDashboard";
import NewsletterSignup from "@/components/NewsletterSignup";
import BusinessCard from "@/components/BusinessCard";
import ImagePicker from "@/components/ImagePicker";
const fallbackImageUrl = "https://images.pexels.com/photos/399772/pexels-photo-399772.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1";
import SettingsDropdown from "@/components/SettingsDropdown";
import { normalizeUrl, BEAT_STORES, BeatStore } from "@/libs/urls";
import ArtistIdHelpModal from "@/components/ArtistIdHelpModal";
import { MUSIC_CATEGORIES, usesSplitSheets } from "@/libs/categories";


const Profile =  () => {
  const [user, setUser] = useState<any>();
  const {data, status} = useSession();
  const [isEditing, setEditing] = useState(false);
  const [formName, setFormName] = useState("");
  const [formUserName, setFormUserName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [avatarImage, setAvatarImage] = useState<string | null>(null);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [instagram, setInstagram] = useState("");
  const [twitter, setTwitter] = useState("");
  const [discord, setDiscord] = useState("");
  const [facebook, setFacebook] = useState("");
  const [linkedin, setLinkedIn] = useState("");
  const [youtube, setYouTube] = useState("");
  const [bluesky, setBluesky] = useState("");
  const [upscrolled, setUpscrolled] = useState("");
  const [tiktok, setTikTok] = useState("");
  const [github, setGithub] = useState("");
  const [patreon, setPatreon] = useState("");
  const [substack, setSubstack] = useState("");
  const [telegram, setTelegram] = useState("");
  const [etsy, setEtsy] = useState("");
  const [website, setWebsite] = useState("");
  const [bio, setBio] = useState("");
  const [category, setCategory] = useState<string[]>([]);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [spotify, setSpotify] = useState("");
  const [appleMusic, setAppleMusic] = useState("");
  const [tidal, setTidal] = useState("");
  const [amazonMusic, setAmazonMusic] = useState("");
  const [soundcloud, setSoundCloud] = useState("");
  const [deezer, setDeezer] = useState("");
  const [pandora, setPandora] = useState("");
  const [youtubeMusic, setYouTubeMusic] = useState("");
  const [bandcamp, setBandcamp] = useState("");
  const [muso, setMuso] = useState("");
  // beat stores (shown to producers): BeatStars, Airbit, TrakTrain
  const [beatStores, setBeatStores] = useState<Record<BeatStore, string>>({ beatstars: "", airbit: "", traktrain: "" });
  const [displayEmail, setDisplayEmail] = useState(Boolean);
  const [epkLink, setEpkLink] = useState<{ enabled?: boolean; pageId?: string; url?: string }>({});
  const [epkPages, setEpkPages] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [linkInBioHasLinks, setLinkInBioHasLinks] = useState<boolean | null>(null);
  const [welcomeDismissedLocally, setWelcomeDismissedLocally] = useState(false);
  const [metaPixelId, setMetaPixelId] = useState("");
  const [isEditingPixel, setIsEditingPixel] = useState(false);
  const [pixelInput, setPixelInput] = useState("");
  const [pixelSaving, setPixelSaving] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [alertMsg, setAlertMsgRaw] = useState("");
  const [alertOk, setAlertOk] = useState(false);
  const setAlertt = (msg: string, ok = false) => { setAlertMsgRaw(msg); setAlertOk(ok); };
  const [embedCopied, setEmbedCopied] = useState(false);
  const [showNewsletterStyle, setShowNewsletterStyle] = useState(false);
  const [showArtistIdHelp, setShowArtistIdHelp] = useState(false);
  const [newsletterStyle, setNewsletterStyle] = useState<{
    heading?: string; subtitle?: string; buttonColor?: string; textColor?: string; bgColor?: string;
    showInstagram?: boolean; showPhone?: boolean;
    requireName?: boolean; requireInstagram?: boolean; requirePhone?: boolean;
  }>({});
  const setNL = (patch: Record<string, string | boolean>) => setNewsletterStyle(prev => ({ ...prev, ...patch }));
  
// In Profile.tsx, add this function before the return statement

const disconnectPrintify = async () => {
  if (confirm('Are you sure you want to disconnect your Printify store?')) {
    try {
      await fetch('/api/printify/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      
      alert('✅ Printify disconnected successfully!');
      // Refresh to update the UI
      window.location.reload();
    } catch (error) {
      alert('❌ Failed to disconnect Printify');
    }
  }
};

  // Replace the existing validation functions and add missing ones:

const validateUsername = (value: string) => {
  // Remove spaces and convert to lowercase
  const cleanValue = value.replace(/\s+/g, '').toLowerCase();
  
  // Check for invalid characters (only allow letters, numbers, underscore, hyphen, period)
  if (!/^[a-zA-Z0-9_.-]*$/.test(cleanValue)) {
      setAlertt("Username can only contain letters, numbers, underscores, hyphens, and periods.");
      return false;
  }
  
  // Check minimum length
  if (cleanValue.length > 0 && cleanValue.length < 3) {
      setAlertt("Username must be at least 3 characters long.");
      return false;
  }
  
  // Check maximum length
  if (cleanValue.length > 30) {
      setAlertt("Username cannot be longer than 30 characters.");
      return false;
  }
  
  // Check if username starts with a letter or number
  if (cleanValue.length > 0 && !/^[a-zA-Z0-9]/.test(cleanValue)) {
      setAlertt("Username must start with a letter or number.");
      return false;
  }
  
  setAlertt("");
  return true;
};

const validateName = (value: string) => {
  if (value.length > 50) {
    setAlertt("Name cannot be longer than 50 characters.");
    return false;
  }
  if (value.includes("@") || value.includes("http")) {
    setAlertt("Name cannot contain @ symbols or links.");
    return false;
  }
  setAlertt("");
  return true;
};

const validateLocation = (value: string) => {
  if (value.length > 100) {
    setAlertt("Location cannot be longer than 100 characters.");
    return false;
  }
  if (value.includes("@") || value.includes("http")) {
    setAlertt("Location cannot contain @ symbols or links.");
    return false;
  }
  setAlertt("");
  return true;
};

const validateBio = (value: string) => {
  if (value.length > 500) {
    setAlertt("Bio cannot be longer than 500 characters.");
    return false;
  }
  if (value.includes("@")) {
    setAlertt("Bio cannot contain @ symbols.");
    return false;
  }
  setAlertt("");
  return true;
};

const validateEmail = (value: string) => {
  if (!value) {
    setAlertt("Email cannot be empty.");
    return false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    setAlertt("Please enter a valid email address.");
    return false;
  }
  setAlertt("");
  return true;
};

const validateWebsite = (value: string) => {
  if (!value) return true; // Empty is allowed
  // A missing https:// is fixed automatically (here and again on save),
  // not treated as invalid input.
  if (value.length > 200) {
    setAlertt("Website URL is too long.");
    return false;
  }
  setAlertt("");
  return true;
};

const validateSocialHandle = (value: string, platform: string) => {
  if (!value) return true; // Empty is allowed
  
  if (value.includes("@") && platform !== "youtube") {
    setAlertt(`${platform} handle cannot contain @ symbols.`);
    return false;
  }
  
  if (value.includes("http")) {
    setAlertt(`${platform} handle should not contain links.`);
    return false;
  }
  
  if (value.includes(" ")) {
    setAlertt(`${platform} handle cannot contain spaces.`);
    return false;
  }
  
  if (value.length > 50) {
    setAlertt(`${platform} handle is too long.`);
    return false;
  }
  
  setAlertt("");
  return true;
};

const validateYouTubeHandle = (value: string) => {
  if (!value) return true; // Empty is allowed
  
  if (!value.includes("@")) {
    setAlertt("YouTube handle must include @ symbol.");
    return false;
  }
  
  if (value.includes("http")) {
    setAlertt("YouTube handle should not contain links.");
    return false;
  }
  
  if (value.includes(" ")) {
    setAlertt("YouTube handle cannot contain spaces.");
    return false;
  }
  
  setAlertt("");
  return true;
};

const validateFacebookLink = (value: string) => {
  if (!value) return true; // Empty is allowed

  // A missing https:// is fixed automatically (here and again on save),
  // not treated as invalid input.
  if (!value.includes("facebook.com")) {
    setAlertt("Must be a valid Facebook URL.");
    return false;
  }

  setAlertt("");
  return true;
};

const validateBandcampLink = (value: string) => {
  if (!value) return true; // Empty is allowed

  // Accepts a bare handle ("artistname"), a bandcamp.com URL, or an
  // artist's custom domain — all get turned into a working link on save.
  if (/\s/.test(value)) {
    setAlertt("Bandcamp handle or URL cannot contain spaces.");
    return false;
  }

  setAlertt("");
  return true;
};

const validateSpotifyURI = (value: string) => {
  if (!value) return true; // Empty is allowed
  
  // Can be either Spotify URI or artist ID
  if (value.includes(" ")) {
    setAlertt("Spotify URI/ID cannot contain spaces.");
    return false;
  }
  
  if (value.length > 100) {
    setAlertt("Spotify URI/ID is too long.");
    return false;
  }
  
  setAlertt("");
  return true;
};

const validateArtistID = (value: string, platform: string) => {
  if (!value) return true; // Empty is allowed
  
  if (value.includes(" ")) {
    setAlertt(`${platform} Artist ID cannot contain spaces.`);
    return false;
  }
  
  if (value.includes("@") || value.includes("http")) {
    setAlertt(`${platform} Artist ID should not contain @ or links.`);
    return false;
  }
  
  if (value.length > 100) {
    setAlertt(`${platform} Artist ID is too long.`);
    return false;
  }
  
  setAlertt("");
  return true;
};

const handleNameChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state so user can type
  setFormName(newValue);
  
  // Validate only if there's a value, but don't prevent typing
  if (newValue && !validateName(newValue)) {
    // Error already set in validateName function
  } else {
    setAlertt("");
  }
};

const handleUserNameChange = (e: any) => {
  const newValue = e.target.value.replace(/\s+/g, '').toLowerCase();
  // Always update the state so user can type
  setFormUserName(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateUsername(newValue)) {
    // Error already set in validateUsername function
  } else {
    setAlertt("");
  }
};

const handleLocationChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setLocation(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateLocation(newValue)) {
    // Error already set in validateLocation function
  } else {
    setAlertt("");
  }
};

const handleBioChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setBio(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateBio(newValue)) {
    // Error already set in validateBio function
  } else {
    setAlertt("");
  }
};

const handleEmailChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state so user can type
  setFormEmail(newValue);

  // Validate only if there's a value
  if (newValue && !validateEmail(newValue)) {
    // Error already set in validateEmail function
  } else {
    setAlertt("");
  }
};

const handleWebsiteChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setWebsite(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateWebsite(newValue)) {
    // Error already set in validateWebsite function
  } else {
    setAlertt("");
  }
};

const handleInstagramChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setInstagram(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateSocialHandle(newValue, "Instagram")) {
    // Error already set in validateSocialHandle function
  } else {
    setAlertt("");
  }
};

const handleTwitterChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setTwitter(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateSocialHandle(newValue, "Twitter")) {
    // Error already set in validateSocialHandle function
  } else {
    setAlertt("");
  }
};

const handleDiscordChange = (e: any) => {
  const newValue = (e.currentTarget?.value ?? "").trim();
  // Always update the state
  setDiscord(newValue);
  // clear any prior alerts
  setAlertt("");
};

const handleFacebookChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setFacebook(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateFacebookLink(newValue)) {
    // Error already set in validateFacebookLink function
  } else {
    setAlertt("");
  }
};

const handleLinkedInChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setLinkedIn(newValue);

  // LinkedIn can be a personal profile or a company page, so unlike other
  // social fields this one accepts a pasted URL, not just a bare handle.
  if (newValue.includes(" ")) {
    setAlertt("LinkedIn URL or handle cannot contain spaces.");
  } else {
    setAlertt("");
  }
};

const handleYouTubeChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setYouTube(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateYouTubeHandle(newValue)) {
    // Error already set in validateYouTubeHandle function
  } else {
    setAlertt("");
  }
};

const handleTikTokChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setTikTok(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateSocialHandle(newValue, "TikTok")) {
    // Error already set in validateSocialHandle function
  } else {
    setAlertt("");
  }
};

const handleGithubChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setGithub(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateSocialHandle(newValue, "GitHub")) {
    // Error already set in validateSocialHandle function
  } else {
    setAlertt("");
  }
};

const handleEtsyChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setEtsy(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateSocialHandle(newValue, "Etsy")) {
    // Error already set in validateSocialHandle function
  } else {
    setAlertt("");
  }
};

const handlePatreonChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setPatreon(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateSocialHandle(newValue, "Patreon")) {
    // Error already set in validateSocialHandle function
  } else {
    setAlertt("");
  }
};

const handleTelegramChange = (e: any) => {
  const newValue = (e.target?.value ?? "").trim();
  // Always update the state so user can type / clear the field
  setTelegram(newValue);

  // Validate only if there's a value
  if (newValue && !validateSocialHandle(newValue, "Telegram")) {
    // Error already set in validateSocialHandle function
  } else {
    setAlertt("");
  }
};

const handleSubstackChange = (e: any) => {
  const newValue = (e.target?.value ?? "").trim();
  // Always update the state
  setSubstack(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateSocialHandle(newValue, "Substack")) {
    // Error already set in validateSocialHandle function
  } else {
    setAlertt("");
  }
};

const handleSpotifyChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setSpotify(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateSpotifyURI(newValue)) {
    // Error already set in validateSpotifyURI function
  } else {
    setAlertt("");
  }
};

const handleAppleMusicChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setAppleMusic(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateArtistID(newValue, "Apple Music")) {
    // Error already set in validateArtistID function
  } else {
    setAlertt("");
  }
};

const handleSoundcloudChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setSoundCloud(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateSocialHandle(newValue, "SoundCloud")) {
    // Error already set in validateSocialHandle function
  } else {
    setAlertt("");
  }
};

const handleTidalChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setTidal(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateArtistID(newValue, "Tidal")) {
    // Error already set in validateArtistID function
  } else {
    setAlertt("");
  }
};

const handleAmazonMusicChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setAmazonMusic(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateArtistID(newValue, "Amazon Music")) {
    // Error already set in validateArtistID function
  } else {
    setAlertt("");
  }
};

const handleMusoChange = (e: any) => {
  const newValue = e.target.value;
  setMuso(newValue);
  // A Muso.ai profile link, e.g. https://muso.ai/s/... or muso.ai/profile/...
  if (newValue && (/\s/.test(newValue) || !/muso\.ai/i.test(newValue))) {
    setAlertt("Paste your Muso.ai profile link (muso.ai/...).");
  } else {
    setAlertt("");
  }
};

const handleBandcampChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setBandcamp(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateBandcampLink(newValue)) {
    // Error already set in validateBandcampLink function
  } else {
    setAlertt("");
  }
};

const handleDeezerChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setDeezer(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateArtistID(newValue, "Deezer")) {
    // Error already set in validateArtistID function
  } else {
    setAlertt("");
  }
};

const handlePandoraChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setPandora(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateArtistID(newValue, "Pandora")) {
    // Error already set in validateArtistID function
  } else {
    setAlertt("");
  }
};

const handleYouTubeMusicChange = (e: any) => {
  const newValue = e.target.value;
  // Always update the state
  setYouTubeMusic(newValue);
  
  // Validate only if there's a value
  if (newValue && !validateArtistID(newValue, "YouTube Music")) {
    // Error already set in validateArtistID function
  } else {
    setAlertt("");
  }
};

  // Takes the value explicitly so "Remove" can save an empty ID without
  // racing the pixelInput state update.
  const saveMetaPixel = async (value: string = pixelInput) => {
    setPixelSaving(true);
    try {
      const formData = new FormData();
      formData.append("metaPixelId", value.trim());
      const res: any = await apiClient.post("/user", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const saved = res?.data?.metaPixelId ?? "";
      setMetaPixelId(saved);
      setUser((prev: any) => ({ ...prev, metaPixelId: saved }));
      setIsEditingPixel(false);
    } catch (e: any) {
      setAlertt(e?.message || "Failed to save Pixel ID");
    } finally {
      setPixelSaving(false);
    }
  };

  const getUser = async () => {
    try {
      const { data } = await apiClient.get("/get-user");
      console.log(data);
      setAvatarImage(data?.image);
      setFormName(data.name);
      setFormUserName(data.username);
      setFormEmail(data.email);
      setDisplayEmail(data.displayEmail);
      setEpkLink(data.epkLink && typeof data.epkLink === "object" ? data.epkLink : {});
      setLocation(data.location);
      setBirthDate(data.birthDate ? String(data.birthDate).slice(0, 10) : "");
      setWebsite(data.website);
      setBio(data.bio);
      setCategory(Array.isArray(data.category) ? data.category : []);
      setInstagram(data.instagram);
      setTwitter(data.twitter);
      setFacebook(data.facebook);
      setDiscord(data.discord);
      setLinkedIn(data.linkedin);
      setYouTube(data.youtube);
      setBluesky(data.bluesky || "");
      setUpscrolled(data.upscrolled || "");
      setTikTok(data.tiktok);
      setGithub(data.github);
      setPatreon(data.patreon);
      setSubstack(data.substack);
      setTelegram(data.telegram);
      setEtsy(data.etsy);
      setSpotify(data.spotify);
      setAppleMusic(data.appleMusic);
      setTidal(data.tidal);
      setAmazonMusic(data.amazonMusic);
      setSoundCloud(data.soundcloud);
      setDeezer(data.deezer);
      setPandora(data.pandora);
      setYouTubeMusic(data.youtubeMusic);
      setBandcamp(data.bandcamp);
      setMuso(data.muso || "");
      setBeatStores({ beatstars: data.beatstars || "", airbit: data.airbit || "", traktrain: data.traktrain || "" });
      setMetaPixelId(data.metaPixelId || "");
      setNewsletterStyle(data.newsletterStyle && typeof data.newsletterStyle === "object" ? data.newsletterStyle : {});
      setUser(data);
  
    } catch (e) {
      //console.error(e?.message);
      setAlertt(e?.message);
    } 
  }

  useEffect(() => {
    getUser();
    setFormEmail(data?.user?.email ?? "");
    if(!avatarImage){
      setAvatarImage(data?.user?.image ?? null);
    }
    loadGallery();
    // Their EPKs, for the "Display EPK" picker
    apiClient.get("/get-release-pages")
      .then((r: any) => setEpkPages((r?.data ?? []).filter((p: any) => p.pageType === "epk")))
      .catch(() => {});
  }, []);

  // Drives the "Setup Links Page" nudge on the Visit button below.
  useEffect(() => {
    if (!user?.username) return;
    fetch("/api/get-links")
      .then(r => r.json())
      .then(j => setLinkInBioHasLinks(Array.isArray(j?.data?.links) && j.data.links.length > 0))
      .catch(() => setLinkInBioHasLinks(false));
  }, [user?.username]);

  useEffect(() => {
   if(!user){
    getUser();
   }else{
    //console.log("user:");
    //console.log(user);
   }
  }, [user]);


      useEffect(() => {
        document.title = "Profile | Influanto";
  
        // Update meta description
        let metaDescription = document.querySelector('meta[name="description"]');
        if (!metaDescription) {
          metaDescription = document.createElement('meta');
          metaDescription.setAttribute('name', 'description');
          document.head.appendChild(metaDescription);
        }
        metaDescription.setAttribute('content', 'Profile | Influanto.');
        
        // Update og:title
        let ogTitle = document.querySelector('meta[property="og:title"]');
        if (!ogTitle) {
          ogTitle = document.createElement('meta');
          ogTitle.setAttribute('property', 'og:title');
          document.head.appendChild(ogTitle);
        }
        ogTitle.setAttribute('content', 'Profile | Influanto');
  
        // Update og:description
        let ogDescription = document.querySelector('meta[property="og:description"]');
        if (!ogDescription) {
          ogDescription = document.createElement('meta');
          ogDescription.setAttribute('property', 'og:description');
          document.head.appendChild(ogDescription);
        }
        ogDescription.setAttribute('content', 'The all in one marketing platform for artists, musicians, and creators.');
        
        // Update twitter:title
        let twitterTitle = document.querySelector('meta[name="twitter:title"]');
        if (!twitterTitle) {
          twitterTitle = document.createElement('meta');
          twitterTitle.setAttribute('name', 'twitter:title');
          document.head.appendChild(twitterTitle);
        }
        twitterTitle.setAttribute('content', 'Profile | Influanto');
  
        // Update twitter:description
        let twitterDescription = document.querySelector('meta[name="twitter:description"]');
        if (!twitterDescription) {
          twitterDescription = document.createElement('meta');
          twitterDescription.setAttribute('name', 'twitter:description');
          document.head.appendChild(twitterDescription);
        }
        twitterDescription.setAttribute('content', 'The all in one marketing platform for artists, musicians, and creators.');
      }, []);
  
  
    // In your component where the disconnect button is
  const handleDisconnect = async () => {
    try {
      console.log('🔄 Starting disconnect...');
      
      const response = await fetch('/api/printify-disconnect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Disconnect successful:', data);
        
        // Refresh the page or update state to reflect changes
        window.location.reload(); // or use your state management
        
      } else {
        const error = await response.json();
        console.error('❌ Disconnect failed:', error);
      }
    } catch (error) {
      console.error('❌ Disconnect error:', error);
    }
  };

  const handleEditProfile = async (e:any) => {
    e.preventDefault();
    console.log('Edit Profile');
    console.log(user.email);
    setIsLoading(true);
    try {
      // Create FormData object to handle file uploads
      const formData = new FormData();
      formData.append("newsletterStyle", JSON.stringify(newsletterStyle || {}));
      if (formName != null && formName != "") formData.append("name", formName);
      if (formUserName != null && formUserName != "") formData.append("username", formUserName);
      if (formEmail !== undefined && formEmail !== null && formEmail !== "") formData.append("email", formEmail);
      if (displayEmail !== undefined && displayEmail !== null) formData.append("displayEmail", displayEmail.toString());
      if (epkLink.enabled || Object.keys(user?.epkLink ?? {}).length) formData.append("epkLink", JSON.stringify(epkLink));
      if (location !== undefined && location !== null) formData.append("location", location);
      formData.append("birthDate", birthDate || "");
      if (website !== undefined && website !== null) formData.append("website", website);
      if (bio !== undefined && bio !== null) formData.append("bio", bio);
      formData.append("category", JSON.stringify(category));
      if (instagram !== undefined && instagram !== null) formData.append("instagram", instagram);
      if (twitter !== undefined && twitter !== null) formData.append("twitter", twitter);
      if (facebook !== undefined && facebook !== null) formData.append("facebook", facebook);
      if (discord !== undefined && discord !== null) formData.append("discord", discord);
      if (linkedin !== undefined && linkedin !== null) formData.append("linkedin", linkedin);
      if (youtube !== undefined && youtube !== null) formData.append("youtube", youtube);
      if (bluesky !== undefined && bluesky !== null) formData.append("bluesky", bluesky);
      if (upscrolled !== undefined && upscrolled !== null) formData.append("upscrolled", upscrolled);
      if (tiktok !== undefined && tiktok !== null) formData.append("tiktok", tiktok);
      if (github !== undefined && github !== null) formData.append("github", github);
      if (patreon !== undefined && patreon !== null) formData.append("patreon", patreon);
      if (substack !== undefined && substack !== null) formData.append("substack", substack);
      if (telegram !== undefined && telegram !== null) formData.append("telegram", telegram);
      if (etsy !== undefined && etsy !== null) formData.append("etsy", etsy);
      if (spotify !== undefined && spotify !== null) formData.append("spotify", spotify);
      if (appleMusic !== undefined && appleMusic !== null) formData.append("appleMusic", appleMusic);
      if (tidal !== undefined && tidal !== null) formData.append("tidal", tidal);
      if (amazonMusic !== undefined && amazonMusic !== null) formData.append("amazonMusic", amazonMusic);
      if (soundcloud !== undefined && soundcloud !== null) formData.append("soundcloud", soundcloud);
      if (deezer !== undefined && deezer !== null) formData.append("deezer", deezer);
      if (pandora !== undefined && pandora !== null) formData.append("pandora", pandora);
      if (youtubeMusic !== undefined && youtubeMusic !== null) formData.append("youtubeMusic", youtubeMusic);
      if (bandcamp !== undefined && bandcamp !== null) formData.append("bandcamp", bandcamp);
      if (muso !== undefined && muso !== null) formData.append("muso", muso);
      (Object.keys(beatStores) as BeatStore[]).forEach((k) => { if (beatStores[k]) formData.append(k, beatStores[k]); });

      // Only append the image if one is set
      if (avatarImage) {
        formData.append("image", avatarImage);
      }

      // Send the form data
      const { data } = await apiClient.post("/user", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      // Reflect the saved data immediately (a new avatar in particular
      // otherwise keeps showing the old image until a full page reload).
      setUser(data);
      if (data?.image) setAvatarImage(data.image);
    } catch (error) {
      console.error("Error:", error.response || error.message);
      posthog.captureException(error);
      setAlertt(error?.message || "An unknown error occurred");
    } finally {
      setIsLoading(false);
      setEditing(false);
      posthog.capture("profile_updated");
      setAlertt("Profile updated successfully", true);
    }
  };

  const loadGallery = () => {
    fetch('/api/my-images').then(r => r.json()).then(j => setGalleryImages(Array.isArray(j?.images) ? j.images : [])).catch(() => {});
  };

  const dismissNewsletterLimitBanner = async () => {
    setUser((prev: any) => ({ ...prev, newsletterLimitBannerDismissed: true }));
    try {
      const fd = new FormData();
      fd.append("newsletterLimitBannerDismissed", "true");
      await apiClient.post("/user", fd, { headers: { "Content-Type": "multipart/form-data" } });
    } catch { /* local state already reflects the dismissal */ }
  };

  const containerStyle = {
    width: "100%", // Limit width on larger screens
    margin: "0 auto", // Center the container
    padding: "10px", // Add padding to prevent content from touching edges
  };
  

   // Check if user data is not yet loaded
  if (!user) {
    return <div>Loading...</div>;
  }else if (user && !isEditing){
    return (
     <>
      {!user.username && !welcomeDismissedLocally && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 text-black">
            <div className="text-4xl mb-2 text-gray-300"><FontAwesomeIcon icon={faHand} /></div>
            <h3 className="text-lg font-bold mb-3">Welcome to Influanto!</h3>
            <p className="text-sm text-gray-600 mb-3">Here&apos;s how to get set up:</p>
            <ol className="text-sm text-gray-700 list-decimal list-inside space-y-2 mb-4">
              <li>Set up your <strong>profile</strong> first — add your bio and all your links.</li>
              <li>Head to the <strong>Link in Bio</strong> page to build your public page.</li>
              <li>Click <strong>Visit</strong> at the bottom of that page to share your link.</li>
            </ol>
            <p className="text-sm text-gray-600 mb-5">
              From there you can also create release pages, generate QR codes, set up split sheets, and more — all from the sidebar.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-end">
              <button
                className="btn btn-sm"
                onClick={() => setWelcomeDismissedLocally(true)}
              >
                I&apos;ll do this later
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => { setWelcomeDismissedLocally(true); setEditing(true); }}
              >
                Set Up My Profile
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="dash-page bg-white dash-card text-black" style={containerStyle}>
        {user.newsletterLimitNotified && !user.newsletterLimitBannerDismissed && (
          <div className="relative mb-4 p-4 pr-10 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
            <button
              type="button"
              className="absolute top-2 right-2 text-amber-500 hover:text-amber-700"
              onClick={dismissNewsletterLimitBanner}
              aria-label="Dismiss"
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
            <p className="font-semibold mb-1">Your newsletter subscriber list is full</p>
            <p className="mb-3">
              You&apos;ve hit the free plan&apos;s 50-subscriber limit, so new newsletter signups on your Link in Bio and Release Pages are paused. Unlock unlimited newsletter subscribers with Influanto Pro — start with a 14-day free trial.
            </p>
            <div className="max-w-xs">
              <ButtonCheckout mode="subscription" priceId={config.stripe.plans[1].priceId} buttonText="Upgrade to Pro" />
            </div>
          </div>
        )}
         <div className="w-full flex justify-between items-center">
            <h2 className="dash-title mb-2">
              <span className="dash-title__icon"><FontAwesomeIcon icon={faUser} /></span>
              Profile
            </h2>
           

            {/* settings */}
            <div className="flex justify-end items-center gap-2 mb-4 mt-4">
              <SettingsDropdown />

              <button
              type="button"
              className="dash-btn dash-btn--soft"
              onClick={() => setEditing(true)}>
              Edit
            </button>

              {user?.username && (
                linkInBioHasLinks === false ? (
                  <button
                    type="button"
                    className="dash-btn dash-btn--danger"
                    onClick={() => { window.location.href = "/dashboard?tab=link-in-bio"; }}
                  >
                    Setup Links Page
                  </button>
                ) : (
                  <a
                    href={`https://influanto.com/${user.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dash-btn dash-btn--primary"
                  >
                    Visit
                  </a>
                )
              )}
            </div>
          </div>
          <br></br>

          {/* Desktop: profile summary on the left (stays in view), everything else on the right */}
          <div className="lg:grid lg:grid-cols-[minmax(260px,1fr)_2.2fr] lg:gap-8 lg:items-start">
          <div className="lg:sticky lg:top-6 lg:p-5 lg:rounded-2xl lg:border lg:border-gray-100 lg:bg-gray-50" style={{margin:"0 auto",  textAlign:"center" }}>
            <img src={avatarImage || fallbackImageUrl} style={{ borderRadius: '50%', width:"75px", height:"75px", display:"inline"}} alt="Avatar" />
            <p>{user.name}</p>
            <p>{user.username}</p>
            {Array.isArray(user.category) && user.category.length > 0 && (
              <p className="text-xs text-gray-500">{user.category.join(" · ")}</p>
            )}
            <p>
              {user.location && <span className='mr-2'><FontAwesomeIcon icon={faLocation} /> {user.location}</span>}
              {user.website && <a href={normalizeUrl(user.website)} target="_blank"><FontAwesomeIcon icon={faGlobe} /> Website</a>}
            </p>
          
            <p className="text-xs">{user.bio}</p>
            <h3 className="mt-5">Socials</h3>
            {user.instagram && <a href={"https://instagram.com/" + user.instagram } target="_blank" style={{marginRight:"10px", color:"orange"}}><FontAwesomeIcon icon={faInstagram} /></a>}
            {user.tiktok && <a href={"https://tiktok.com/@" + user.tiktok } target="_blank" style={{marginRight:"10px", color:"pink"}}><FontAwesomeIcon icon={faTiktok} /></a>}
            {user.twitter && <a href={"https://twitter.com/" + user.twitter } target="_blank" style={{marginRight:"10px", color:"lightblue"}}><FontAwesomeIcon icon={faTwitter} /></a>}
            {user.facebook && <a href={normalizeUrl(user.facebook)} target="_blank" style={{marginRight:"10px", color:"blue"}}><FontAwesomeIcon icon={faFacebook} /></a>}
            {user.discord && <a href={user.discord } target="_blank" style={{marginRight:"10px", color:"purple"}}><FontAwesomeIcon icon={faDiscord} /></a>}
            {user.etsy && <a href={"https://etsy.com/shop/" + user.etsy } target="_blank" style={{marginRight:"10px", color:"brown"}}><FontAwesomeIcon icon={faEtsy} /></a> }
            {user.youtube && <a href={"https://youtube.com/@" + user.youtube } target="_blank" style={{marginRight:"10px", color:"red"}}><FontAwesomeIcon icon={faYoutube} /></a>}
            {user.bluesky && <a href={"https://bsky.app/profile/" + user.bluesky } target="_blank" style={{marginRight:"10px", color:"#1185fe"}}><FontAwesomeIcon icon={faBluesky} /></a>}
            {user.upscrolled && <a href={"https://upscrolled.com/" + user.upscrolled } target="_blank" style={{marginRight:"10px", color:"#181b20", fontWeight:"bold", fontSize:"0.85rem"}}>Upscrolled</a>}
            {user.telegram && <a href={"https://t.me/" + user.telegram } target="_blank" style={{marginRight:"10px", color:"lightblue"}}><FontAwesomeIcon icon={faTelegram} /></a>}
            {user.linkedin && <a href={"https://linkedin.com/" + user.linkedin } target="_blank" style={{marginRight:"10px", color:"darkblue"}}><FontAwesomeIcon icon={faLinkedin} /></a>}
            {user.github && <a href={"https://github.com/" + user.github } target="_blank" style={{marginRight:"10px"}}><FontAwesomeIcon icon={faGithub} /></a>}
            {user.patreon && <a href={"https://patreon.com/" + user.patreon } target="_blank" style={{marginRight:"10px", color:"black"}}><FontAwesomeIcon icon={faPatreon} /></a>}
            {user.substack && <a href={"https://substack.com/" + user.substack } target="_blank" style={{display:"inline-block"}}><img src="/substack.png" width={16}/></a>}
            {displayEmail && <a href={`mailto:${user.email}`}><FontAwesomeIcon icon={faEnvelope} color="grey" /></a>}

            <h3 className="mt-5">Listen</h3>
            {user.spotify && <a href={"https://open.spotify.com/artist/" + user.spotify } target="_blank" style={{marginRight:"10px", color:"green"}}><FontAwesomeIcon icon={faSpotify} /></a>}
            {user.appleMusic && <a href={"https://music.apple.com/" + user.appleMusic } target="_blank" style={{marginRight:"10px", color:"pink"}}><FontAwesomeIcon icon={faApple} /></a>}
            {user.tidal && <a href={"https://tidal.com/" + user.tidal } target="_blank" style={{marginRight:"10px", color:"black", display:"inline-block"}}><img src="/tidal.png" width={16}/></a>}
            {user.youtubeMusic && <a href={"https://music.youtube.com/channel/" + user.youtubeMusic } target="_blank" style={{marginRight:"10px", color:"red"}}><FontAwesomeIcon icon={faSquareYoutube} /></a>}
            {user.amazonMusic && <a href={"https://music.amazon.com/" + user.amazonMusic } target="_blank" style={{marginRight:"10px", color:"orange"}}><FontAwesomeIcon icon={faAmazon} /></a>}
            {user.soundcloud && <a href={"https://soundcloud.com/" + user.soundcloud } target="_blank" style={{marginRight:"10px", color:"orange"}}><FontAwesomeIcon icon={faSoundcloud} /></a>}
            {user.deezer && <a href={"https://deezer.com/" + user.deezer } target="_blank" style={{marginRight:"10px", color:"purple"}}><FontAwesomeIcon icon={faDeezer} /></a>}
            {user.pandora && <a href={"https://pandora.com/" + user.pandora } target="_blank" style={{marginRight:"10px", color:"darkblue", display:"inline-block"}}><img src="/pandora.png" width={16}/></a>}
            {user.bandcamp && <a href={normalizeUrl(user.bandcamp)} target="_blank" style={{marginRight:"10px", color:"lightblue"}}><FontAwesomeIcon icon={faBandcamp} /></a>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {user.muso && <a href={normalizeUrl(user.muso)} target="_blank" rel="noopener noreferrer" title="Muso" style={{marginRight:"10px", display:"inline-flex", alignItems:"center"}}><img src="/muso.png" alt="Muso" style={{width:"1em", height:"1em", objectFit:"contain", borderRadius:"20%"}} /></a>}
            {(Object.keys(BEAT_STORES) as BeatStore[]).map((k) => user[k] ? (
              <a key={k} href={normalizeUrl(user[k])} target="_blank" title={BEAT_STORES[k].name} style={{marginRight:"10px", display:"inline-flex", alignItems:"center"}}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={BEAT_STORES[k].icon} alt={BEAT_STORES[k].name} style={{width:"1em", height:"1em", objectFit:"contain"}} />
              </a>
            ) : null)}
            
            <br></br>
            {alertMsg && <div className="alert mt-10 w-full" style={alertOk ? { backgroundColor: "#16a34a", color: "#fff", border: "1px #16a34a solid" } : undefined}>{alertMsg}</div>}
            
            <br></br>

          </div>
          {/* Right column on desktop: analytics, newsletter, cards, integrations */}
          <div className="min-w-0">
            <AnalyticsDashboard />

            {/* ── Newsletter Embed ── */}
            {user?.username && (() => {
              const embedCode = `<iframe src="https://influanto.com/embed/newsletter/${user.username}" width="100%" height="440" style="border:none;max-width:480px;" title="Newsletter signup"></iframe>`;
              return (
                <div className="mt-4 p-5 border border-gray-200 rounded-2xl bg-white text-left">
                  <div className="flex items-center gap-2 mb-1">
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg,#4f46e5,#3b82f6)', color: '#fff', fontSize: 15 }}><FontAwesomeIcon icon={faEnvelope} /></span>
                    <h3 className="font-bold text-base text-gray-800">Embed your newsletter</h3>
                  </div>
                  <p className="text-sm text-gray-500 mb-3">Paste this code on any website to collect newsletter signups (works once newsletter signups are enabled on your Link in Bio).</p>
                  <textarea
                    readOnly
                    onFocus={(e) => e.currentTarget.select()}
                    value={embedCode}
                    rows={3}
                    className="w-full text-xs font-mono p-2 border border-gray-200 rounded bg-gray-50 text-gray-700"
                  />
                  {/* Wraps on phones instead of running off the card */}
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={async () => { try { await navigator.clipboard.writeText(embedCode); setEmbedCopied(true); setTimeout(() => setEmbedCopied(false), 2000); } catch { /* ignore */ } }}
                    >
                      {embedCopied ? <><FontAwesomeIcon icon={faCheck} className="mr-1" /> Copied</> : <><FontAwesomeIcon icon={faCopy} className="mr-1" /> Copy embed code</>}
                    </button>
                    {!showNewsletterStyle && (
                      <button type="button" className="btn btn-sm btn-outline" onClick={() => setShowNewsletterStyle(true)}>
                        <FontAwesomeIcon icon={faPen} className="mr-1" /> Edit style
                      </button>
                    )}
                    <a href={`/embed/newsletter/${user.username}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost text-indigo-600">Preview</a>
                  </div>
                </div>
              );
            })()}

            {/* ── Newsletter Style ── */}
            {showNewsletterStyle && (
            <div className="mt-4 p-5 border border-gray-200 rounded-2xl bg-white text-left">
              <div className="flex items-center gap-2 mb-1">
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg,#4f46e5,#3b82f6)', color: '#fff', fontSize: 15 }}><FontAwesomeIcon icon={faPalette} /></span>
                <h3 className="font-bold text-base text-gray-800">Newsletter Style</h3>
              </div>
              <p className="text-sm text-gray-500 mb-3">Customize the signup form that appears on your pages and embed.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Heading</label>
                  <input className="input input-sm input-bordered w-full" placeholder="Join my newsletter" value={newsletterStyle.heading ?? ""} onChange={e => setNL({ heading: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Subtitle</label>
                  <input className="input input-sm input-bordered w-full" placeholder="Get updates on new releases…" value={newsletterStyle.subtitle ?? ""} onChange={e => setNL({ subtitle: e.target.value })} />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 mt-3">
                <label className="flex items-center gap-2 text-sm">Button
                  <input type="color" className="w-8 h-8 rounded border border-gray-300 cursor-pointer" value={newsletterStyle.buttonColor || "#4f46e5"} onChange={e => setNL({ buttonColor: e.target.value })} />
                </label>
                <label className="flex items-center gap-2 text-sm">Text
                  <input type="color" className="w-8 h-8 rounded border border-gray-300 cursor-pointer" value={newsletterStyle.textColor || "#111827"} onChange={e => setNL({ textColor: e.target.value })} />
                </label>
                <label className="flex items-center gap-2 text-sm">Background
                  <input type="color" className="w-8 h-8 rounded border border-gray-300 cursor-pointer" value={newsletterStyle.bgColor || "#ffffff"} onChange={e => setNL({ bgColor: e.target.value })} />
                </label>
              </div>

              {/* Field toggles */}
              <div className="mt-4 pt-3 border-t border-gray-100">
                <p className="text-xs font-semibold text-gray-500 mb-2">Fields</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                  {([
                    ["Show Instagram field", !!newsletterStyle.showInstagram, (v: boolean) => setNL({ showInstagram: v, ...(!v ? { requireInstagram: false } : {}) })],
                    ["Show phone number field", !!newsletterStyle.showPhone, (v: boolean) => setNL({ showPhone: v, ...(!v ? { requirePhone: false } : {}) })],
                    ["Require name", !!newsletterStyle.requireName, (v: boolean) => setNL({ requireName: v })],
                    ...(newsletterStyle.showInstagram ? [["Require Instagram", !!newsletterStyle.requireInstagram, (v: boolean) => setNL({ requireInstagram: v })] as const] : []),
                    ...(newsletterStyle.showPhone ? [["Require phone number", !!newsletterStyle.requirePhone, (v: boolean) => setNL({ requirePhone: v })] as const] : []),
                  ] as const).map(([label, checked, onToggle]) => (
                    <label key={label} className="flex items-center gap-2 text-sm cursor-pointer">
                      <button type="button" role="switch" aria-checked={checked}
                        onClick={() => onToggle(!checked)}
                        style={{ width: 38, height: 22, borderRadius: 999, background: checked ? '#4f46e5' : '#cbd5e1', position: 'relative', border: 'none', cursor: 'pointer', flexShrink: 0, transition: 'background .2s' }}>
                        <span style={{ position: 'absolute', top: 2, left: checked ? 18 : 2, width: 18, height: 18, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,.3)', transition: 'left .2s' }} />
                      </button>
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Live preview */}
              <div className="mt-4">
                <p className="text-xs font-semibold text-gray-500 mb-1">Preview</p>
                <div className="rounded-lg border border-gray-200 p-2" style={{ background: "#f3f4f6" }}>
                  <NewsletterSignup username={user?.username || "you"} source="link_in_bio" fields={["name", "email"]} style={newsletterStyle} />
                </div>
              </div>

              <div className="flex gap-2 mt-3">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  // Discard unsaved edits
                  setNewsletterStyle(user?.newsletterStyle && typeof user.newsletterStyle === "object" ? user.newsletterStyle : {});
                  setShowNewsletterStyle(false);
                }}
              >
                Close style
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={async () => {
                  try {
                    const fd = new FormData();
                    fd.append("newsletterStyle", JSON.stringify(newsletterStyle || {}));
                    await apiClient.post("/user", fd, { headers: { "Content-Type": "multipart/form-data" } });
                    setUser((prev: any) => ({ ...prev, newsletterStyle }));
                    setAlertt("Newsletter style saved", true);
                    setShowNewsletterStyle(false);
                  } catch { setAlertt("Could not save newsletter style"); }
                }}
              >
                Save newsletter style
              </button>
              </div>
            </div>
            )}

            {/* ── Business Cards ── */}
            <div className="mt-5 p-5 border border-gray-200 rounded-2xl bg-white text-left">
              <div className="flex items-center gap-2 mb-1">
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg,#4f46e5,#3b82f6)', color: '#fff', fontSize: 15 }}><FontAwesomeIcon icon={faCreditCard} /></span>
                <span className="font-semibold text-sm text-gray-800">Digital Business Card</span>
              </div>
              <p className="text-sm text-gray-500 mb-4">Create a digital business card for Google or Apple Wallet. Let people scan the QR code for a shortcut to your Links page.</p>
              {user?.username ? (
                <BusinessCard user={user} setUser={setUser} />
              ) : (
                <p className="text-sm text-gray-400">Set a username to generate your business card.</p>
              )}
            </div>

            {/* ── Integrations ── */}
            <div className="mt-5 p-5 border border-gray-200 rounded-2xl bg-white text-left">
              <div className="flex items-center gap-2 mb-4">
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: 7, background: 'linear-gradient(135deg,#4f46e5,#3b82f6)', color: '#fff', fontSize: 13 }}><FontAwesomeIcon icon={faPlug} /></span>
                <h3 className="m-0 font-semibold text-base">Integrations</h3>
              </div>

              <div className="flex items-center gap-2 mb-3">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#0866FF" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10z"/>
                </svg>
                <span className="font-semibold text-sm text-gray-800">Meta Pixel</span>
              </div>

              {isEditingPixel ? (
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    className="input input-sm w-full border border-gray-300"
                    placeholder="Enter Pixel ID (e.g. 1234567890)"
                    value={pixelInput}
                    onChange={(e) => setPixelInput(e.target.value)}
                    autoFocus
                  />
                  <p className="text-xs text-gray-400">
                    Find your Pixel ID in Meta Events Manager → Data Sources.{" "}
                    <a
                      href="/blog/how-to-set-up-meta-pixel-for-musicians"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 font-medium hover:underline"
                    >
                      Setup &amp; testing guide ↗
                    </a>
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => saveMetaPixel()}
                      disabled={pixelSaving}
                      className="btn btn-primary btn-sm"
                    >
                      {pixelSaving ? "Saving…" : "Save"}
                    </button>
                    <button
                      onClick={() => setIsEditingPixel(false)}
                      className="btn btn-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : user?.metaPixelId ? (
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-green-700"><FontAwesomeIcon icon={faCircleCheck} className="mr-1.5" /> Pixel Connected</div>
                    <div className="text-xs text-gray-500 mt-0.5">ID: {user.metaPixelId}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setPixelInput(user.metaPixelId); setIsEditingPixel(true); }}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => { setPixelInput(""); saveMetaPixel(""); }}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">No pixel connected</p>
                    <a
                      href="/blog/how-to-set-up-meta-pixel-for-musicians"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 font-medium hover:underline"
                    >
                      How to create &amp; test a pixel ↗
                    </a>
                  </div>
                  <button
                    onClick={() => { setPixelInput(""); setIsEditingPixel(true); }}
                    className="btn btn-sm btn-outline"
                  >
                    Connect Pixel
                  </button>
                </div>
              )}

              {/* Show connection status if connected */}
              {user?.printifyShopId && (
                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-green-800">
                        <FontAwesomeIcon icon={faCircleCheck} className="mr-1.5" /> Printify Store Connected
                      </div>
                      <div className="text-xs text-green-600 mt-1">
                        Store: {user.printifyStoreName || 'Connected Store'}<br/>
                        Shop ID: {user.printifyShopId}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDisconnect()}
                      className="text-xs text-red-600 hover:text-red-800 underline"
                    >
                      Disconnect
                    </button>
                  </div>
                </div>
              )}

              <PrintifyIntegration user={user} />
            </div>

          {/* Premium Sign Up - Enhanced aesthetic version */}
          {!user.hasAccess &&
          <div className="mt-6 p-6 bg-gradient-to-br from-blue-50 via-purple-50 to-indigo-50 border border-blue-200 rounded-xl shadow-lg">
            {/* Header with icon */}
            <div className="text-center mb-4">
              <h3 className="text-lg font-bold text-gray-800 mb-1">
                Unlock Premium Features
              </h3>
            </div>

            {/* Features grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              <div className="flex items-center space-x-2 text-sm text-gray-700">
                <span className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                  <FontAwesomeIcon icon={faCheck} className="text-green-600 text-xs" />
                </span>
                <span>Advanced Styling Features</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-700">
                <span className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                  <FontAwesomeIcon icon={faCheck} className="text-green-600 text-xs" />
                </span>
                <span>Advanced QR Code Generator</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-700">
                <span className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                  <FontAwesomeIcon icon={faCheck} className="text-green-600 text-xs" />
                </span>
                <span>More Release Pages</span>
              </div>
            </div>

            {/* CTA Button */}
            <div className="text-center">
              <ButtonCheckout
                mode="subscription"
                priceId={config.stripe.plans[1].priceId} 
              />
              
              {/* Enhanced trial notice */}
              <div className="mt-4 p-3 bg-white/60 backdrop-blur-sm rounded-lg border border-white/20">
                <div className="flex items-center justify-center space-x-2 mb-1">
                  <FontAwesomeIcon icon={faClock} className="text-lg" />
                  <span className="text-sm font-semibold text-gray-800">
                    14-Day FREE Trial
                  </span>
                  <FontAwesomeIcon icon={faClock} className="text-lg" />
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Start your free trial today • No commitment required • Cancel anytime
                </p>
                <div className="flex items-center justify-center space-x-4 mt-2 text-xs text-gray-500">
                  <div className="flex items-center space-x-1">
                    <FontAwesomeIcon icon={faCreditCard} />
                    <span>No charges for 14 days</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <FontAwesomeIcon icon={faRotate} />
                    <span>Cancel with one click</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          }
          </div>
          </div>{/* /profile grid */}
        </div>
     </>
    );
  }else if (isEditing){
    return (
      <div className="dash-page profile-edit bg-white dash-card" style={containerStyle}>
        <style>{`.profile-edit label, .profile-edit h1, .profile-edit h2, .profile-edit h3 { color:#000 !important; }`}</style>
        <div className="w-full flex flex-wrap">
        <h2 className="text-xl sm:text-2xl font-bold mb-2 inline">Profile</h2>
        <br></br>
      
      <form>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 w-full">
          {/* Left column: avatar, bio, location, website */}
          <div>
            <div className="flex items-center mb-3">
              <img src={avatarImage || fallbackImageUrl} style={{ borderRadius: '50%', width:"75px", height:"75px"}} alt="Avatar" />
              <button type="button" className="btn btn-xs btn-outline ml-3" onClick={() => setAvatarPickerOpen(true)}>
                Change photo
              </button>
            </div>
            <label style={{display:"block"}}>Bio</label>
            <textarea
              rows={4}
              className="textarea textarea-bordered mb-2 w-3/4"
              placeholder="Describe Yourself"
              value={bio || ""}
              onChange={(e) => handleBioChange(e)}
            />
            <br />
            <label style={{display:"block"}}>Location</label>
            <input
              type="text"
              className="input mb-2 w-3/4"
              placeholder="Enter Your Location"
              value={location || ""}
              onChange={(e) => handleLocationChange(e)}
            />
            <br />
            <label style={{display:"block"}}>Date of Birth</label>
            <input
              type="date"
              className="input mb-1 w-3/4"
              value={birthDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setBirthDate(e.target.value)}
            />
            <p className="text-xs text-gray-500 mb-2 w-3/4">Private — never shown on your public pages. You must be at least 13 to use Influanto.</p>
            <label style={{display:"block"}}>Category</label>
            {!showCategoryPicker && (
              <button
                type="button"
                className="btn btn-sm btn-outline mb-2"
                onClick={() => setShowCategoryPicker(true)}
              >
                {category.length > 0 ? "Edit category" : "+ Select category"}
              </button>
            )}
            {category.length > 0 && !showCategoryPicker && (
              <p className="text-xs text-gray-500 mb-2">{category.join(" · ")}</p>
            )}
            {showCategoryPicker && (
              <div className="mb-2 p-3 border border-gray-200 rounded-md bg-gray-50 w-3/4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-56 overflow-y-auto mb-2">
                  {MUSIC_CATEGORIES.map((c) => (
                    <label key={c} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-xs"
                        checked={category.includes(c)}
                        onChange={(e) => {
                          setCategory((prev) =>
                            e.target.checked ? [...prev, c] : prev.filter((x) => x !== c)
                          );
                        }}
                      />
                      {c}
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-xs btn-primary"
                  onClick={() => setShowCategoryPicker(false)}
                >
                  Done
                </button>
              </div>
            )}
          </div>
          {/* Right column: name, username, website, email */}
          <div>
            <label style={{display:"block"}}>Name</label>
            <input
              type="text"
              className="input mb-2 w-3/4"
              required
              placeholder="Enter your name"
              value={formName || ""}
              onChange={(e) => handleNameChange(e)}
            />
            <br />
            <label style={{display:"block"}}>Username</label>
            <input
              type="text"
              className="input mb-2 w-3/4"
              required
              placeholder="Enter your username"
              value={formUserName || ""}
              onChange={(e) => handleUserNameChange(e)}
            />
            <br />
            <label style={{display:"block"}}>Website</label>
            <input
              type="text"
              className="input mb-2 w-3/4"
              placeholder="Website Link"
              value={website || ""}
              onChange={(e) => handleWebsiteChange(e)}
            />
            <br />
            <label style={{display:"block"}}>Email</label>
            <input
              type="email"
              className="input mb-2 w-3/4"
              required
              placeholder="Enter your email"
              value={formEmail || ""}
              onChange={(e) => handleEmailChange(e)}
            />
            <label style={{display:"block"}}>
              <input
                type="checkbox"
                className="mr-2"
                checked={displayEmail || false}
                onChange={(e) => setDisplayEmail(e.target.checked)}
              />
              Display Email
            </label>
            <label style={{display:"block"}}>
              <input
                type="checkbox"
                className="mr-2"
                checked={!!epkLink.enabled}
                onChange={(e) => setEpkLink(prev => ({
                  ...prev,
                  enabled: e.target.checked,
                  // Default to their first EPK when turning it on
                  ...(e.target.checked && !prev.pageId && !prev.url && epkPages[0] ? { pageId: String(epkPages[0].id) } : {}),
                }))}
              />
              Display {usesSplitSheets(category) ? "EPK" : "Portfolio"}
            </label>
            {epkLink.enabled && (
              <div className="mt-1 mb-2">
                {epkPages.length > 0 && (
                  <select
                    className="select select-bordered mb-2 w-3/4"
                    value={epkLink.pageId || "custom"}
                    onChange={(e) => setEpkLink(prev => e.target.value === "custom"
                      ? { ...prev, pageId: "" }
                      : { ...prev, pageId: e.target.value })}
                  >
                    {epkPages.map(p => <option key={p.id} value={String(p.id)}>{p.name || p.slug || "Untitled EPK"}</option>)}
                    <option value="custom">Custom link</option>
                  </select>
                )}
                {(!epkPages.length || !epkLink.pageId) && (
                  <input
                    type="text"
                    className="input mb-2 w-3/4"
                    placeholder={`${usesSplitSheets(category) ? "EPK" : "Portfolio"} link (https://…)`}
                    value={epkLink.url || ""}
                    onChange={(e) => setEpkLink(prev => ({ ...prev, url: e.target.value, pageId: "" }))}
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Socials + Listen as two separate cards (side by side on desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6 w-full">
          {/* Socials card */}
          <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
          <h1 className="mb-3">Socials</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
              <div className="mb-2">
                <label style={{display:"block"}}>Instagram</label>
                <input type="text" className="input w-full" placeholder="handle" value={instagram || ""} onChange={(e) => handleInstagramChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Twitter(X)</label>
                <input type="text" className="input w-full" placeholder="handle" value={twitter || ""} onChange={(e) => handleTwitterChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Discord</label>
                <input type="text" className="input w-full" placeholder="link" value={discord || ""} onChange={(e) => handleDiscordChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>FaceBook</label>
                <input type="text" className="input w-full" placeholder="link" value={facebook || ""} onChange={(e) => handleFacebookChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>LinkedIn URL or Handle</label>
                <input type="text" className="input w-full" placeholder="https://linkedin.com/company/... or handle" value={linkedin || ""} onChange={(e) => handleLinkedInChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Etsy</label>
                <input type="text" className="input w-full" placeholder="handle" value={etsy || ""} onChange={(e) => handleEtsyChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>TikTok</label>
                <input type="text" className="input w-full" placeholder="handle" value={tiktok || ""} onChange={(e) => handleTikTokChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>YouTube</label>
                <input type="text" className="input w-full" placeholder="@handle" value={youtube || ""} onChange={(e) => handleYouTubeChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Bluesky</label>
                <input type="text" className="input w-full" placeholder="handle.bsky.social" value={bluesky || ""} onChange={(e) => setBluesky(e.target.value)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Upscrolled</label>
                <input type="text" className="input w-full" placeholder="handle" value={upscrolled || ""} onChange={(e) => setUpscrolled(e.target.value)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Telegram</label>
                <input type="text" className="input w-full" placeholder="handle" value={telegram || ""} onChange={(e) => handleTelegramChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>GitHub</label>
                <input type="text" className="input w-full" placeholder="handle" value={github || ""} onChange={(e) => handleGithubChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>SubStack</label>
                <input type="text" className="input w-full" placeholder="handle" value={substack || ""} onChange={(e) => handleSubstackChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Patreon</label>
                <input type="text" className="input w-full" placeholder="handle" value={patreon || ""} onChange={(e) => handlePatreonChange(e)} />
              </div>
            </div>
          </div>

          {/* Listen card */}
          <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
            <div className="flex items-center gap-2 mb-3">
              <h1>Listen</h1>
              <button
                type="button"
                onClick={() => setShowArtistIdHelp(true)}
                className="text-xs text-indigo-600 hover:underline"
              >
                How to find my artist ID?
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
              <div className="mb-2">
                <label style={{display:"block"}}>Spotify</label>
                <input type="text" className="input w-full" placeholder="Spotify ArtistID" value={spotify || ""} onChange={(e) => handleSpotifyChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Apple Music</label>
                <input type="text" className="input w-full" placeholder="artist-name/artistID" value={appleMusic || ""} onChange={(e) => handleAppleMusicChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>YouTube Music</label>
                <input type="text" className="input w-full" placeholder="Channel ID" value={youtubeMusic || ""} onChange={(e) => handleYouTubeMusicChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Amazon Music</label>
                <input type="text" className="input w-full" placeholder="Artist ID" value={amazonMusic || ""} onChange={(e) => handleAmazonMusicChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Bandcamp URL or Handle</label>
                <input type="text" className="input w-full" placeholder="https://bandcamp.com or artistname" value={bandcamp || ""} onChange={(e) => handleBandcampChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Soundcloud</label>
                <input type="text" className="input w-full" placeholder="handle" value={soundcloud || ""} onChange={(e) => handleSoundcloudChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Tidal</label>
                <input type="text" className="input w-full" placeholder="Artist ID" value={tidal || ""} onChange={(e) => handleTidalChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Pandora</label>
                <input type="text" className="input w-full" placeholder="Artist ID" value={pandora || ""} onChange={(e) => handlePandoraChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Deezer</label>
                <input type="text" className="input w-full" placeholder="Artist ID" value={deezer || ""} onChange={(e) => handleDeezerChange(e)} />
              </div>
              <div className="mb-2">
                <label style={{display:"block"}}>Muso.ai Profile Link</label>
                <input type="text" className="input w-full" placeholder="https://muso.ai/s/..." value={muso || ""} onChange={(e) => handleMusoChange(e)} />
              </div>
            </div>
            {/* Beat stores: for producers (or anyone who already added one) */}
            {(category.some((c) => /producer|beatmaker/i.test(c)) || Object.values(beatStores).some(Boolean)) && (
              <>
                <h1 className="mt-4 mb-2">Beat stores</h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                  {(Object.keys(BEAT_STORES) as BeatStore[]).map((k) => (
                    <div className="mb-2" key={k}>
                      <label style={{display:"block"}}>{BEAT_STORES[k].name}</label>
                      <input
                        type="text"
                        className="input w-full"
                        placeholder={`${BEAT_STORES[k].domain.replace(/^www\./, "")}/yourname or yourname`}
                        value={beatStores[k]}
                        onChange={(e) => setBeatStores((b) => ({ ...b, [k]: e.target.value.replace(/\s+/g, "") }))}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>{/* end Listen card */}
        </div>{/* end Socials + Listen grid */}
        {showArtistIdHelp && <ArtistIdHelpModal onClose={() => setShowArtistIdHelp(false)} />}
        {avatarPickerOpen && (
          <ImagePicker
            images={galleryImages}
            uploadPreset="ReleasePageImages"
            uploadOptions={{ publicId: `user_${user?.id}_avatar_${Date.now()}` }}
            onUploaded={(result: any) => { setAvatarImage(result.info?.secure_url || ""); loadGallery(); }}
            onSelect={(url: string) => setAvatarImage(url)}
            onClose={() => setAvatarPickerOpen(false)}
            title="Choose Profile Photo"
          />
        )}
        {alertMsg && <div className="alert mt-5 w-full" style={alertOk ? {backgroundColor:"#16a34a", color: "#fff", border:"1px #16a34a solid"} : {backgroundColor:"darkred", border:"1px darkred solid"}}>{alertMsg}</div>}
        <button 
          className="btn btn-primary btn-block btn-sm btn-narrow"
          style={{width:"35%", display:"inline", margin:"8% 0 0"}}
          onClick={(e) => handleEditProfile(e)} 
          type="submit">
          Submit
      </button>
      <button
        className="btn btn-alert btn-block btn-sm btn-narrow"
        style={{ width: "35%", display: "inline", margin: "2% 5%" }}
        onClick={() => setEditing(false)}>
        Cancel
      </button>
      </form>
        </div>
      </div>
      );
    }   
};

export default Profile;