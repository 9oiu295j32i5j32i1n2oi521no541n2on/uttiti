"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://ygczcwuwmxhnbbfipfby.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlnY3pjd3V3bXhobmJiZmlwZmJ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4OTQzNjgsImV4cCI6MjA4ODQ3MDM2OH0.aebFpEk5bk7m8TQjeOfwqXerGNMfEi1EubR7xc6QZzU"
);

const logoUrl = (_color: string) => "https://i.imgur.com/eTQEcYh.png";
const barberImageUrl = (slug: string) => `/barbers/${slug}.jpeg`;
const bgImageUrl = (name: string) => `/backgrounds/${name}`;

const DESKTOP_SLIDES = [
  "1.png",
  "2.png",
  "3.png",
  "4.png",
];

const MOBILE_SLIDES = [
  "mobile/1.jpeg",
  "mobile/2.jpeg",
  "mobile/3.jpeg",
  "mobile/4.jpeg",
  "mobile/5.jpeg",
  "mobile/6.jpeg",
];

const KLIJENTI_IMAGES = [
  "/klijenti/1.png",
  "/klijenti/2.png",
  "/klijenti/3.png",
];

const getServicePrice = (service: any, isLocation2: boolean) =>
  isLocation2 ? service.price_location2 : service.price;

interface CustomerData {
  email: string;
  name: string;
  phone: string;
  birthDay: string;
  birthMonth: string;
  birthYear: string;
}

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedSalon, setSelectedSalon] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<any>(null);
  const [selectedBarber, setSelectedBarber] = useState<any>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<any>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showSlotWarning, setShowSlotWarning] = useState(false);
  const [customer, setCustomer] = useState<CustomerData>({
    email: "",
    name: "",
    phone: "",
    birthDay: "",
    birthMonth: "",
    birthYear: "",
  });
  const [navVisible, setNavVisible] = useState(true);
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [birthPicker, setBirthPicker] = useState<string | null>(null);
  const [addons, setAddons] = useState<any[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [salons, setSalons] = useState<any[]>([]);
  const [slots, setSlots] = useState<Record<string, string[]>>({});
  const [transitionPhase, setTransitionPhase] = useState<string | null>(null);
  const [services, setServices] = useState<any[]>([]);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [showKlijenti, setShowKlijenti] = useState(false);
  const [klijentSlide, setKlijentSlide] = useState(0);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const dates = useRef(
    (() => {
      const result = [];
      const dayNames = ["Ned", "Pon", "Uto", "Sre", "Čet", "Pet", "Sub"];
      const now = new Date();
      for (let i = 0; i < 14; i++) {
        const d = new Date(now);
        d.setDate(now.getDate() + i);
        result.push({
          date: d,
          day: dayNames[d.getDay()],
          dayNum: d.getDate(),
          month: d.getMonth() + 1,
          year: d.getFullYear(),
          formatted: `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}/${d.getFullYear()}`,
          iso: d.toISOString().split("T")[0],
        });
      }
      return result;
    })()
  ).current;

  const slides = DESKTOP_SLIDES;

  useEffect(() => {
    const loadServices = async () => {
      const { data } = await supabase
        .from("services")
        .select("*")
        .order("display_order");
      if (data) {
        setServices(
          data.map((s: any) => ({
            ...s,
            price: s.price ? parseFloat(s.price) : null,
            price_location2: s.price_location2
              ? parseFloat(s.price_location2)
              : null,
          }))
        );
      }
    };

    loadServices();

    const channel = supabase
      .channel("services-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "services" },
        () => loadServices()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 768px)");
    setIsMobile(mql.matches);
    const handler = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
      setCurrentSlide(0);
    };
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    loadSalons();
  }, []);

  const loadSalons = async () => {
    const { data: locations } = await supabase
      .from("locations")
      .select("*")
      .order("name");
    const { data: barbers } = await supabase
      .from("barbers")
      .select("*")
      .order("display_order");

    if (locations && barbers) {
      setSalons(
        [...locations]
          .sort((a: any, b: any) => {
            const aIsPetra = a.name.includes("Petra");
            const bIsPetra = b.name.includes("Petra");
            return aIsPetra && !bIsPetra
              ? -1
              : !aIsPetra && bIsPetra
                ? 1
                : 0;
          })
          .map((loc: any) => {
            const isPetra = loc.name.includes("Petra");
            const locBarbers = barbers
              .filter((b: any) => b.location_id === loc.id)
              .sort(
                (a: any, b: any) =>
                  (a.display_order || 0) - (b.display_order || 0)
              )
              .map((b: any) => ({
                id: b.id,
                name: b.name,
                slug: b.name
                  .toLowerCase()
                  .replace(/đ/g, "dj")
                  .replace(/č/g, "c")
                  .replace(/ć/g, "c")
                  .replace(/š/g, "s")
                  .replace(/ž/g, "z")
                  .replace(/[^a-z]/g, ""),
                image_url: b.image_url,
              }));
            return {
              id: loc.id,
              name: "Fening Cuts",
              address: "Kraljevica Marka 58",
              fullName: loc.name,
              slug: "kraljevica-marka",
              image: isPetra ? "shop.jpeg" : "shop2.jpeg",
              barbers: locBarbers,
            };
          })
      );
    }
  };

  useEffect(() => {
    if (selectedDate && selectedSalon) {
      loadSlots();
    }
  }, [selectedDate, selectedSalon]);

  const loadSlots = async () => {
    if (!selectedDate || !selectedSalon) return;
    setSlotsLoading(true);
    const barberIds = selectedSalon.barbers.map((b: any) => b.id);
    const { data } = await supabase
      .from("barber_available_slots")
      .select("*")
      .in("barber_id", barberIds)
      .eq("slot_date", selectedDate.iso)
      .eq("is_booked", false)
      .order("slot_time");

    const slotMap: Record<string, string[]> = {};
    if (data) {
      data.forEach((s: any) => {
        if (!slotMap[s.barber_id]) slotMap[s.barber_id] = [];
        slotMap[s.barber_id].push(s.slot_time.slice(0, 5));
      });
    }
    setSlots(slotMap);
    setSlotsLoading(false);
  };

  useEffect(() => {
    if (!selectedDate || !selectedSalon) return;
    const channel = supabase
      .channel("slots-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "barber_available_slots",
          filter: `slot_date=eq.${selectedDate.iso}`,
        },
        () => loadSlots()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedDate, selectedSalon]);

  useEffect(() => {
    window.scrollTo(0, 0);
    const t = setTimeout(() => {
      setFadeOut(true);
      setTimeout(() => setLoading(false), 1000);
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("feningCutsCustomer");
    if (saved) {
      try {
        setCustomer(JSON.parse(saved));
      } catch {
        console.error("Error loading saved customer data");
      }
    }
  }, []);

  useEffect(() => {
    const count = slides.length;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % count);
    }, 3000);
    return () => clearInterval(interval);
  }, [slides.length]);

  useEffect(() => {
    const handler = () => {
      setNavVisible(window.scrollY < 10);
    };
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisibleSections((prev) => new Set(Array.from(prev).concat([entry.target.id])));
          }
        });
      },
      { threshold: 0.1 }
    );

    Object.values(sectionRefs.current).forEach((el) => {
      if (el && observerRef.current) observerRef.current.observe(el);
    });

    return () => {
      observerRef.current?.disconnect();
    };
  }, []);

  const registerSection = (id: string) => (el: HTMLElement | null) => {
    sectionRefs.current[id] = el;
    if (el && observerRef.current) {
      observerRef.current.observe(el);
    }
  };

  const scrollToSection = (id: string) => {
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        const top = el.getBoundingClientRect().top + window.pageYOffset;
        window.scrollTo({ top: top - 20, behavior: "smooth" });
      }
    }, 150);
  };

  const getNextSlotTime = async (
    barberId: string,
    dateIso: string,
    time: string
  ) => {
    const { data } = await supabase
      .from("barber_slot_settings")
      .select("slot_duration")
      .eq("barber_id", barberId)
      .eq("slot_date", dateIso)
      .single();

    const duration = data?.slot_duration || 30;
    const [hours, minutes] = time.split(":").map(Number);
    const totalMinutes = hours * 60 + minutes + duration;
    return `${Math.floor(totalMinutes / 60).toString().padStart(2, "0")}:${(totalMinutes % 60).toString().padStart(2, "0")}`;
  };

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) {
      alert("Molimo izaberite uslugu.");
      return;
    }

    setIsSubmitting(true);

    const isLoc2 = false;
    const basePrice = getServicePrice(selectedService, isLoc2) || 0;
    const addonsNames = addons.map((a: any) => a.name).join(", ");
    const addonsPrice = addons.reduce((sum: number, a: any) => sum + (a.price || 0), 0);
    const serviceName = addonsNames
      ? `${selectedService.name} + ${addonsNames}`
      : selectedService.name;
    const totalPrice = basePrice + addonsPrice;
    const isFullPackage = ["Tension Full Paket", "Tension All Inclusive"].some(
      (n) => selectedService.name?.toLowerCase().includes(n.toLowerCase())
    );

    try {
      if (isFullPackage) {
        const nextTime = await getNextSlotTime(
          selectedBarber.id,
          selectedDate.iso,
          selectedTime!
        );
        const { data: nextSlot } = await supabase
          .from("barber_available_slots")
          .select("*")
          .eq("barber_id", selectedBarber.id)
          .eq("slot_date", selectedDate.iso)
          .eq("slot_time", nextTime + ":00")
          .eq("is_booked", false)
          .single();

        if (!nextSlot) {
          setIsSubmitting(false);
          setShowSlotWarning(true);
          return;
        }

        await supabase
          .from("barber_available_slots")
          .update({ is_booked: true })
          .eq("barber_id", selectedBarber.id)
          .eq("slot_date", selectedDate.iso)
          .eq("slot_time", nextTime + ":00");
      }

      const { data: result, error } = await supabase.rpc("create_appointment", {
        p_barber_id: selectedBarber.id,
        p_service_name: serviceName,
        p_service_price: totalPrice,
        p_customer_name: customer.name,
        p_customer_email: customer.email || null,
        p_customer_phone: customer.phone,
        p_customer_birthday:
          customer.birthYear && customer.birthMonth && customer.birthDay
            ? `${customer.birthYear}-${customer.birthMonth}-${customer.birthDay}`
            : null,
        p_appointment_date: selectedDate.iso,
        p_appointment_time: selectedTime + ":00",
        p_duration_minutes: isFullPackage ? 60 : 30,
        p_status: "confirmed",
      });

      if (error) throw error;

      const cancellationToken = result?.[0]?.cancellation_token;

      await supabase
        .from("barber_available_slots")
        .update({ is_booked: true })
        .eq("barber_id", selectedBarber.id)
        .eq("slot_date", selectedDate.iso)
        .eq("slot_time", selectedTime + ":00");

      setSlots((prev) => ({
        ...prev,
        [selectedBarber.id]:
          prev[selectedBarber.id]?.filter((t) => t !== selectedTime) || [],
      }));

      localStorage.setItem("feningCutsCustomer", JSON.stringify(customer));

      try {
        await fetch("/api/send-confirmation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: customer.name,
            customerEmail: customer.email,
            serviceName,
            servicePrice: totalPrice,
            barberName: selectedBarber.name,
            appointmentDate: selectedDate.iso,
            appointmentTime: selectedTime,
            salonAddress: selectedSalon.address,
            cancellationToken,
          }),
        });
      } catch (err) {
        console.error("Email error:", err);
      }

      setConfirmedBooking({
        service: { name: serviceName, price: totalPrice, addons },
        barber: selectedBarber,
        date: selectedDate,
        time: selectedTime,
      });

      setShowBookingModal(false);
      setSelectedService(null);
      setAddons([]);

      setTransitionPhase("logo");
      setTimeout(() => setTransitionPhase("fade"), 1000);
      setTimeout(() => {
        setTransitionPhase(null);
        setShowSuccess(true);
      }, 1500);
      setTimeout(() => {
        setShowSuccess(false);
        setConfirmedBooking(null);
        setSelectedSalon(null);
        setSelectedDate(null);
        setSelectedBarber(null);
        setSelectedTime(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, 6500);
    } catch (err) {
      console.error("Booking error:", err);
      alert("Došlo je do greške. Pokušajte ponovo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAvailableSlots = (barberId: string) => {
    const barberSlots = slots[barberId] || [];
    if (selectedDate) {
      const now = new Date();
      if (new Date(selectedDate.iso).toDateString() === now.toDateString()) {
        const belgradeTime = new Date(
          now.toLocaleString("en-US", { timeZone: "Europe/Belgrade" })
        );
        const nowMinutes = belgradeTime.getHours() * 60 + belgradeTime.getMinutes();
        return barberSlots.filter((slot) => {
          const [h, m] = slot.split(":").map(Number);
          return h * 60 + m > nowMinutes;
        });
      }
    }
    return barberSlots;
  };

  const openBarberImage = (barber: any) => barberImageUrl(barber.slug);

  return (
    <main className="min-h-screen bg-black text-white">
      {loading && (
        <div
          className={`fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center transition-opacity duration-1000 ${fadeOut ? "opacity-0" : "opacity-100"}`}
        >
          <img
            src={logoUrl("white")}
            alt="Fening Cuts"
            className="w-60 md:w-72 lg:w-80 animate-pulse-logo mt-1 md:-mt-8"
          />
        </div>
      )}

      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-transform duration-300 ${navVisible ? "translate-y-0" : "-translate-y-full"}`}
      >
        <div className="bg-gradient-to-b from-black via-black/80 to-transparent pt-5 pb-12 px-6">
          <h1 className="text-center text-xl md:text-2xl font-light tracking-[0.2em]">
            FENING CUTS
          </h1>
        </div>
      </nav>

      <section className="hero-section">
        {slides.map((slide, i) => (
          <div
            key={i}
            className={`slide ${currentSlide === i ? "active" : ""}`}
            style={{ backgroundImage: `url(${bgImageUrl(slide)})` }}
          />
        ))}
        <div className="overlay" />
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 px-4">
          <img
            src={logoUrl("white")}
            alt="Fening Cuts"
            className="w-60 md:w-72 lg:w-80 hero-logo"
          />
          <p className="text-gray-400 text-xs tracking-[0.3em] mt-4 hero-subtitle">
            MUŠKI FRIZERSKI SALON
          </p>
        </div>
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-4">
          <div className="flex gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentSlide(i)}
                className={`slide-dot ${currentSlide === i ? "active" : ""}`}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
          <div className="text-gray-500 text-xs tracking-[0.2em] flex flex-col items-center">
            <span>SKROLUJ</span>
            <svg
              className="w-4 h-4 mt-1 animate-bounce-slow"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
          </div>
        </div>
      </section>

      <section
        id="salon-section"
        ref={registerSection("salon-section")}
        className={`py-20 px-4 bg-black smooth-section ${visibleSections.has("salon-section") ? "visible" : ""}`}
      >
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-6">
            <a
              href="https://www.instagram.com/fening.cuts/"
              target="_blank"
              rel="noopener noreferrer"
              className="group relative w-full overflow-hidden rounded-lg border border-zinc-800 smooth-card hover:border-white block"
            >
              <div className="aspect-[4/3] w-full">
                <img
                  src="/slika.png"
                  alt="Fening Cuts"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent pointer-events-none" />
              <div className="absolute bottom-0 left-0 right-0 p-8 text-left">
                <h3 className="text-xl md:text-2xl font-semibold tracking-wide">
                  ZAKAŽI TERMIN
                </h3>
                <p className="text-gray-300 text-sm mt-1">
                  Kraljevica Marka 58, Novi Sad
                </p>
                <div className="mt-4 inline-flex items-center gap-2 text-sm text-white font-medium tracking-wider group-hover:gap-3 transition-all duration-300">
                  <span>REZERVIŠI</span>
                  <svg
                    className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </div>
              </div>
            </a>

            <button
              onClick={() => {
                setShowKlijenti(true);
                setKlijentSlide(0);
              }}
              className="group relative w-full overflow-hidden rounded-lg border border-zinc-800 smooth-card hover:border-white"
            >
              <div className="aspect-[4/3] w-full">
                <img
                  src="/slika.png"
                  alt="Klijenti"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent pointer-events-none" />
              <div className="absolute bottom-0 left-0 right-0 p-8 text-left">
                <h3 className="text-xl md:text-2xl font-semibold tracking-wide">
                  KLIJENTI
                </h3>
                <p className="text-gray-300 text-sm mt-1">
                  Pogledaj naše zadovoljne mušterije
                </p>
                <div className="mt-4 inline-flex items-center gap-2 text-sm text-white font-medium tracking-wider group-hover:gap-3 transition-all duration-300">
                  <span>POGLEDAJ</span>
                  <svg
                    className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {selectedSalon && (
        <section
          id="date-section"
          ref={registerSection("date-section")}
          className={`py-20 px-4 bg-zinc-950 smooth-section ${visibleSections.has("date-section") ? "visible" : ""}`}
        >
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
              <div>
                <h2 className="text-xl md:text-2xl font-light tracking-[0.2em]">
                  IZABERI DATUM
                </h2>
                <p className="text-gray-500 text-sm mt-1">
                  Kraljevica Marka 58, Novi Sad
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedSalon(null);
                  setSelectedDate(null);
                  setSelectedBarber(null);
                  setSelectedTime(null);
                  scrollToSection("salon-section");
                }}
                className="text-gray-500 text-sm underline underline-offset-4 hover:text-white transition"
              >
                &larr; Promeni salon
              </button>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {dates.map((d, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setSelectedDate(d);
                    setSelectedBarber(null);
                    setSelectedTime(null);
                    scrollToSection("barber-section");
                  }}
                  className={`date-btn p-3 rounded text-center ${selectedDate?.iso === d.iso ? "selected" : ""}`}
                >
                  <div className="text-xs opacity-60">{d.day}</div>
                  <div className="text-lg font-semibold">{d.dayNum}</div>
                  <div className="text-xs opacity-40">{d.month}.</div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {selectedDate && (
        <section
          id="barber-section"
          ref={registerSection("barber-section")}
          className={`py-20 px-4 bg-black smooth-section ${visibleSections.has("barber-section") ? "visible" : ""}`}
        >
          <div className="max-w-5xl mx-auto">
            <h2 className="text-xl md:text-2xl font-light tracking-[0.2em] mb-2">
              IZABERI BERBERA I TERMIN
            </h2>
            <p className="text-gray-500 text-sm mb-12">
              {selectedDate.day}, {selectedDate.formatted}
            </p>
            {slotsLoading ? (
              <div className="text-center py-12">
                <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin mx-auto" />
                <p className="text-gray-500 mt-4">Učitavanje termina...</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {selectedSalon.barbers.map((barber: any) => {
                  const available = getAvailableSlots(barber.id);
                  return (
                    <div
                      key={barber.id}
                      className="bg-zinc-900 rounded-lg overflow-hidden"
                    >
                      <div className="aspect-square bg-zinc-800 relative">
                        <img
                          src={openBarberImage(barber)}
                          alt={barber.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${barber.name}&background=222&color=fff&size=400`;
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                        <h3 className="absolute bottom-4 left-4 text-xl font-semibold">
                          {barber.name}
                        </h3>
                      </div>
                      <div className="p-4">
                        <p className="text-xs text-gray-500 mb-3 tracking-wider">
                          SLOBODNI TERMINI
                        </p>
                        {available.length === 0 ? (
                          <p className="text-gray-600 text-sm text-center py-4">
                            Nema slobodnih termina
                          </p>
                        ) : (
                          <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                            {available.map((time, idx) => (
                              <button
                                key={idx}
                                onClick={() => {
                                  setSelectedBarber(barber);
                                  setSelectedTime(time);
                                  setShowBookingModal(true);
                                }}
                                className="time-btn py-2 text-xs rounded"
                              >
                                {time}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      <section
        id="cenovnik"
        ref={registerSection("cenovnik")}
        className={`py-20 px-4 bg-black smooth-section ${visibleSections.has("cenovnik") ? "visible" : ""}`}
      >
        <div className="max-w-2xl mx-auto">
          <h2 className="text-center text-xl md:text-2xl font-light tracking-[0.2em] mb-12">
            CENOVNIK
          </h2>
          <div className="space-y-0">
            {[
              { name: "ŠIŠANJE KLASIKA", price: "100 DIN" },
              { name: "ŠIŠANJE FADE", price: "200 DIN" },
              { name: "ŠIŠANJE FADE + SHAVER", price: "250 DIN" },
              { name: "ŠIŠANJE FADE + SHAVER + MAKAZE", price: "300 DIN" },
            ].map((item, i) => (
              <div
                key={i}
                className={`cenovnik-row flex justify-between items-start py-4 border-b border-zinc-800 ${visibleSections.has("cenovnik") ? "visible" : ""}`}
                style={{ transitionDelay: `${i * 0.05}s` }}
              >
                <div>
                  <span className="text-sm md:text-base text-gray-300">
                    {item.name}
                  </span>
                </div>
                <span className="text-sm md:text-base text-white font-medium whitespace-nowrap ml-4">
                  {item.price}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="o-nama"
        ref={registerSection("o-nama")}
        className={`py-20 px-4 bg-black border-t border-zinc-800 smooth-section ${visibleSections.has("o-nama") ? "visible" : ""}`}
      >
        <div className="max-w-4xl mx-auto">
          <h2 className="text-center text-xl md:text-2xl font-light tracking-[0.2em] mb-16">
            O NAMA
          </h2>
          <div className="grid md:grid-cols-3 gap-12 text-center">
            <div className="stagger-child">
              <div className="w-14 h-14 mx-auto mb-5 rounded-full border border-zinc-700 flex items-center justify-center hover:border-white transition-colors duration-300">
                <svg
                  className="w-6 h-6 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h3 className="font-medium text-sm tracking-wider mb-4">
                RADNO VREME
              </h3>
              <div className="text-sm text-gray-400 space-y-3">
                <div>
                  <p className="text-white font-medium">10:00 - 20:00</p>
                  <p className="text-gray-500 text-xs">Pon - Sub</p>
                </div>
                <div className="pt-2">
                  <p className="text-gray-500">Nedelja</p>
                  <p className="text-white font-medium">Neradna</p>
                </div>
              </div>
            </div>
            <div className="stagger-child">
              <div className="w-14 h-14 mx-auto mb-5 rounded-full border border-zinc-700 flex items-center justify-center hover:border-white transition-colors duration-300">
                <svg
                  className="w-6 h-6 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </div>
              <h3 className="font-medium text-sm tracking-wider mb-4">
                ADRESE
              </h3>
              <div className="text-sm space-y-4">
                <div>
                  <p className="text-gray-400 text-xs mb-1">FENING CUTS</p>
                  <p className="text-white">Kraljevica Marka 58</p>
                  <p className="text-gray-500">Novi Sad</p>
                </div>
              </div>
            </div>
            <div className="stagger-child">
              <div className="w-14 h-14 mx-auto mb-5 rounded-full border border-zinc-700 flex items-center justify-center hover:border-white transition-colors duration-300">
                <svg
                  className="w-6 h-6 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
              </div>
              <h3 className="font-medium text-sm tracking-wider mb-4">
                KONTAKT
              </h3>
              <div className="text-sm space-y-3">
                <div>
                  <p className="text-gray-400">Telefon</p>
                  <a
                    href="tel:+381631445524"
                    className="text-white hover:underline"
                  >
                    063 144 55 24
                  </a>
                </div>
                <div>
                  <p className="text-gray-400">Instagram</p>
                  <a
                    href="https://www.instagram.com/fening.cuts/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white text-xs hover:underline"
                  >
                    @fening.cuts
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Booking Modal */}
      {showBookingModal && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-3 animate-fade-in overflow-y-auto"
          onClick={() => {
            setShowBookingModal(false);
            setSelectedService(null);
            setAddons([]);
          }}
        >
          <div
            className="bg-zinc-900 p-4 md:p-8 rounded-lg max-w-md w-full animate-slide-up my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg md:text-xl font-semibold">
                  Zakaži termin
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  {selectedBarber?.name} &bull; {selectedDate?.formatted} &bull;{" "}
                  {selectedTime}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowBookingModal(false);
                  setSelectedService(null);
                  setAddons([]);
                }}
                className="text-gray-500 hover:text-white text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleBooking} className="space-y-2.5">
              <div>
                <label className="text-xs text-gray-500 block mb-1">
                  Izaberite uslugu *
                </label>
                <select
                  required
                  className="w-full bg-black border border-zinc-700 rounded px-3 py-2.5 text-sm focus:border-white focus:outline-none transition appearance-none cursor-pointer"
                  value={selectedService?.id || ""}
                  onChange={(e) => {
                    setSelectedService(
                      services.find((s) => s.id === e.target.value)
                    );
                    setAddons([]);
                  }}
                >
                  <option value="">-- Izaberite uslugu --</option>
                  {services
                    .filter((s) => !s.is_additional)
                    .map((s) => {
                      const price = getServicePrice(
                        s,
                        false
                      );
                      const desc = s.description ? ` ${s.description}` : "";
                      return (
                        <option key={s.id} value={s.id}>
                          {s.name}
                          {desc}{" "}
                          {price
                            ? `- ${price.toLocaleString()} RSD`
                            : "- cena po dogovoru"}
                        </option>
                      );
                    })}
                </select>
              </div>

              {selectedService?.name?.toLowerCase().includes("šišanje") && (
                <div className="bg-zinc-800/50 rounded-lg p-3">
                  <label className="text-xs text-gray-400 block mb-2">
                    Dodatne usluge (opciono)
                  </label>
                  <div className="space-y-1.5">
                    {services
                      .filter((s) => s.is_additional)
                      .map((s) => {
                        const isAdded = addons.some((a) => a.id === s.id);
                        const price = getServicePrice(
                          s,
                          false
                        );
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              isAdded
                                ? setAddons(addons.filter((a) => a.id !== s.id))
                                : setAddons([...addons, { ...s, price }]);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded text-sm transition ${
                              isAdded
                                ? "bg-white text-black"
                                : "bg-black/50 text-white hover:bg-black/70"
                            }`}
                          >
                            <span>{s.name}</span>
                            <span className="flex items-center gap-2">
                              <span
                                className={isAdded ? "text-black/70" : "text-gray-400"}
                              >
                                {price
                                  ? `${price.toLocaleString()} RSD`
                                  : "po dogovoru"}
                              </span>
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                                  isAdded
                                    ? "bg-black text-white"
                                    : "bg-white/20 text-white"
                                }`}
                              >
                                {isAdded ? "✓" : "+"}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                  </div>
                  {addons.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-zinc-700 flex justify-between text-sm">
                      <span className="text-gray-400">Dodatno:</span>
                      <span className="text-white font-medium">
                        +{addons.reduce((sum, a) => sum + a.price, 0).toLocaleString()} RSD
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <input
                  type="email"
                  required
                  placeholder="Email adresa *"
                  className="w-full bg-black border border-zinc-700 rounded px-3 py-2.5 text-base focus:border-white focus:outline-none transition"
                  style={{ fontSize: "16px" }}
                  value={customer.email}
                  onChange={(e) =>
                    setCustomer({ ...customer, email: e.target.value })
                  }
                />
              </div>
              <div>
                <input
                  type="text"
                  required
                  placeholder="Ime *"
                  className="w-full bg-black border border-zinc-700 rounded px-3 py-2.5 text-base focus:border-white focus:outline-none transition"
                  style={{ fontSize: "16px" }}
                  value={customer.name}
                  onChange={(e) =>
                    setCustomer({ ...customer, name: e.target.value })
                  }
                />
              </div>
              <div>
                <input
                  type="tel"
                  required
                  placeholder="Telefon *"
                  className="w-full bg-black border border-zinc-700 rounded px-3 py-2.5 text-base focus:border-white focus:outline-none transition"
                  style={{ fontSize: "16px" }}
                  value={customer.phone}
                  onChange={(e) =>
                    setCustomer({ ...customer, phone: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">
                  Datum rođenja (za popust)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setBirthPicker("day")}
                    className="w-full bg-black border border-zinc-700 rounded px-2 py-2.5 text-sm text-center flex items-center justify-between"
                  >
                    <span className="flex-1">{customer.birthDay || "Dan"}</span>
                    <svg
                      className="w-4 h-4 text-gray-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBirthPicker("month")}
                    className="w-full bg-black border border-zinc-700 rounded px-2 py-2.5 text-sm text-center flex items-center justify-between"
                  >
                    <span className="flex-1">
                      {customer.birthMonth
                        ? [
                            "Jan",
                            "Feb",
                            "Mar",
                            "Apr",
                            "Maj",
                            "Jun",
                            "Jul",
                            "Avg",
                            "Sep",
                            "Okt",
                            "Nov",
                            "Dec",
                          ][parseInt(customer.birthMonth) - 1]
                        : "Mesec"}
                    </span>
                    <svg
                      className="w-4 h-4 text-gray-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBirthPicker("year")}
                    className="w-full bg-black border border-zinc-700 rounded px-2 py-2.5 text-sm text-center flex items-center justify-between"
                  >
                    <span className="flex-1">
                      {customer.birthYear || "Godina"}
                    </span>
                    <svg
                      className="w-4 h-4 text-gray-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={isSubmitting || !selectedService}
                className="w-full bg-white text-black font-semibold py-3 rounded hover:bg-gray-200 transition disabled:opacity-50 disabled:cursor-not-allowed mt-1"
              >
                {isSubmitting ? "ČEKAJTE..." : "POTVRDI REZERVACIJU"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Birth date picker */}
      {birthPicker && ["day", "month", "year"].includes(birthPicker) && (
        <div
          className="fixed inset-0 bg-black/90 z-[200] flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setBirthPicker(null)}
        >
          <div
            className="bg-zinc-900 rounded-2xl w-full max-w-xs max-h-[70vh] overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-zinc-700 text-center">
              <h3 className="font-medium text-lg">
                {birthPicker === "day" && "Izaberi dan"}
                {birthPicker === "month" && "Izaberi mesec"}
                {birthPicker === "year" && "Izaberi godinu"}
              </h3>
            </div>
            <div className="overflow-y-auto max-h-[50vh] p-2">
              {birthPicker === "day" && (
                <div className="grid grid-cols-5 gap-2">
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setCustomer({
                          ...customer,
                          birthDay: d.toString().padStart(2, "0"),
                        });
                        setBirthPicker(null);
                      }}
                      className={`p-3 rounded-lg text-center text-lg font-medium transition ${
                        customer.birthDay === d.toString().padStart(2, "0")
                          ? "bg-white text-black"
                          : "bg-zinc-800 hover:bg-zinc-700"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
              {birthPicker === "month" && (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    "Jan",
                    "Feb",
                    "Mar",
                    "Apr",
                    "Maj",
                    "Jun",
                    "Jul",
                    "Avg",
                    "Sep",
                    "Okt",
                    "Nov",
                    "Dec",
                  ].map((m, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setCustomer({
                          ...customer,
                          birthMonth: (i + 1).toString().padStart(2, "0"),
                        });
                        setBirthPicker(null);
                      }}
                      className={`p-3 rounded-lg text-center font-medium transition ${
                        customer.birthMonth ===
                        (i + 1).toString().padStart(2, "0")
                          ? "bg-white text-black"
                          : "bg-zinc-800 hover:bg-zinc-700"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
              {birthPicker === "year" && (
                <div className="grid grid-cols-4 gap-2">
                  {Array.from(
                    { length: 80 },
                    (_, i) => new Date().getFullYear() - i
                  ).map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => {
                        setCustomer({ ...customer, birthYear: y.toString() });
                        setBirthPicker(null);
                      }}
                      className={`p-2.5 rounded-lg text-center text-sm font-medium transition ${
                        customer.birthYear === y.toString()
                          ? "bg-white text-black"
                          : "bg-zinc-800 hover:bg-zinc-700"
                      }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="p-3 border-t border-zinc-700">
              <button
                type="button"
                onClick={() => setBirthPicker(null)}
                className="w-full py-3 rounded-lg bg-zinc-800 text-white font-medium"
              >
                Zatvori
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logo transition */}
      {transitionPhase && (
        <div
          className={`fixed inset-0 z-[100] flex items-center justify-center transition-all duration-500 ${
            transitionPhase === "logo" ? "bg-black/90" : ""
          } ${transitionPhase === "fade" ? "bg-black/0" : ""}`}
        >
          <img
            src={logoUrl("white")}
            alt="Fening Cuts"
            className={`w-48 md:w-60 transition-all duration-500 ${
              transitionPhase === "logo" ? "opacity-100 scale-100" : ""
            } ${transitionPhase === "fade" ? "opacity-0 scale-95" : ""}`}
          />
        </div>
      )}

      {/* Slot warning */}
      {showSlotWarning && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80"
          onClick={() => setShowSlotWarning(false)}
        >
          <div
            className="bg-gradient-to-br from-orange-500/90 to-orange-700/80 backdrop-blur-sm text-white px-6 py-6 rounded-lg shadow-2xl animate-slide-up max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center text-center gap-3">
              <svg
                className="w-12 h-12"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <div>
                <p className="font-semibold text-xl">Izaberite drugi termin</p>
                <p className="text-orange-100 text-sm mt-2">
                  Za ovu uslugu je potrebno više vremena. Molimo izaberite
                  termin koji ima slobodan termin posle sebe.
                </p>
              </div>
              <button
                onClick={() => setShowSlotWarning(false)}
                className="mt-2 w-full py-3 rounded-lg bg-white/20 hover:bg-white/30 transition font-medium"
              >
                Razumem
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success confirmation */}
      {showSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="bg-green-600 text-white px-6 py-6 rounded-lg shadow-2xl animate-slide-up max-w-sm w-full">
            <div className="flex flex-col items-center text-center gap-3">
              <svg
                className="w-12 h-12"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <div>
                <p className="font-semibold text-xl">
                  Rezervacija potvrđena!
                </p>
                {confirmedBooking && (
                  <div className="mt-3 text-sm space-y-1 text-green-100">
                    <p>{confirmedBooking.service.name}</p>
                    <p className="font-semibold text-white text-base">
                      {confirmedBooking.service.price
                        ? `Cena: ${confirmedBooking.service.price.toLocaleString()} RSD`
                        : "Cena: po dogovoru"}
                    </p>
                  </div>
                )}
                <p className="text-xs mt-3 text-green-200">
                  Potvrda će biti poslata na email.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Klijenti modal */}
      {showKlijenti && (
        <div
          className="fixed inset-0 bg-black z-50 flex flex-col items-center justify-center animate-fade-in"
          onClick={() => setShowKlijenti(false)}
        >
          <button
            onClick={() => setShowKlijenti(false)}
            className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors z-10"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="absolute top-6 left-6 z-10">
            <p className="text-gray-600 text-xs tracking-[0.3em]">{klijentSlide + 1} / {KLIJENTI_IMAGES.length}</p>
          </div>

          <div
            className="relative w-full h-full flex items-center justify-center p-8 md:p-16"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              key={klijentSlide}
              src={KLIJENTI_IMAGES[klijentSlide]}
              alt={`Klijent ${klijentSlide + 1}`}
              className="max-w-full max-h-full object-contain animate-fade-in-scale select-none"
              draggable={false}
            />
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setKlijentSlide((prev) => (prev - 1 + KLIJENTI_IMAGES.length) % KLIJENTI_IMAGES.length);
            }}
            className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-zinc-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-white transition-all duration-300 bg-black/40 backdrop-blur-sm"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setKlijentSlide((prev) => (prev + 1) % KLIJENTI_IMAGES.length);
            }}
            className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-zinc-700 flex items-center justify-center text-gray-400 hover:text-white hover:border-white transition-all duration-300 bg-black/40 backdrop-blur-sm"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3">
            {KLIJENTI_IMAGES.map((_, i) => (
              <button
                key={i}
                onClick={(e) => {
                  e.stopPropagation();
                  setKlijentSlide(i);
                }}
                className={`transition-all duration-300 ${
                  klijentSlide === i
                    ? "w-8 h-2 rounded-full bg-white"
                    : "w-2 h-2 rounded-full bg-zinc-600 hover:bg-zinc-400"
                }`}
                aria-label={`Klijent ${i + 1}`}
              />
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
