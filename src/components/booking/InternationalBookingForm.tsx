"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { COUNTRIES, getStatesForCountry } from "@/lib/countries";
import { INDIAN_STATES_AND_UTS } from "@/lib/geo";
import {
  Globe,
  Package,
  FileText,
  DollarSign,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Truck,
  ArrowRight,
  BookMarked,
  BookmarkCheck,
  User,
  Loader2,
  Plane,
  Barcode,
  Info,
} from "lucide-react";

export interface LineItem {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  unit_price: number; // in selected currency
  hsn_code: string;
  tax_rate: number;
  total: number;
}

export interface InternationalBookingFormProps {
  isAdminMode?: boolean;
  customerId?: string;
  customerName?: string;
  customerMobile?: string;
  customerEmail?: string;
  savedAddresses?: any[];
  adminCouriers?: { id: string; name: string; code: string }[];
  onSuccess?: (booking: any, awb?: string | null) => void;
}

export function InternationalBookingForm({
  isAdminMode = false,
  customerId,
  customerName = "",
  customerMobile = "",
  customerEmail = "",
  savedAddresses = [],
  adminCouriers = [],
  onSuccess,
}: InternationalBookingFormProps) {
  // Currency State (INR / USD)
  const [currency, setCurrency] = useState<"INR" | "USD">("USD");
  const [exchangeRate, setExchangeRate] = useState<number>(84.0);

  // Form submission & state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<any | null>(null);
  const [createdAwb, setCreatedAwb] = useState<string | null>(null);

  // Address Selection
  const [selectedSenderAddrId, setSelectedSenderAddrId] = useState("");
  const [selectedReceiverAddrId, setSelectedReceiverAddrId] = useState("");
  const [saveSenderAddress, setSaveSenderAddress] = useState(false);
  const [senderAddressLabel, setSenderAddressLabel] = useState("");
  const [saveReceiverAddress, setSaveReceiverAddress] = useState(false);
  const [receiverAddressLabel, setReceiverAddressLabel] = useState("");

  // Sender State (Origin = India)
  const [senderName, setSenderName] = useState(customerName || "");
  const [senderMobile, setSenderMobile] = useState(customerMobile || "");
  const [senderEmail, setSenderEmail] = useState(customerEmail || "");
  const [senderCountry] = useState("India");
  const [senderAddress1, setSenderAddress1] = useState("");
  const [senderCity, setSenderCity] = useState("");
  const [senderDistrict, setSenderDistrict] = useState("");
  const [senderState, setSenderState] = useState("");
  const [senderPincode, setSenderPincode] = useState("");

  // Receiver State (International Destination)
  const [receiverName, setReceiverName] = useState("");
  const [receiverMobile, setReceiverMobile] = useState("");
  const [receiverEmail, setReceiverEmail] = useState("");
  const [receiverPincode, setReceiverPincode] = useState("");
  const [receiverCountry, setReceiverCountry] = useState("United States");
  const [receiverState, setReceiverState] = useState("");
  const [receiverCity, setReceiverCity] = useState("");
  const [receiverAddress1, setReceiverAddress1] = useState("");

  // Commercial Customs & Line Items
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [serviceType, setServiceType] = useState("Express Worldwide (3-5 Days)");
  const [iossNumber, setIossNumber] = useState("");

  // Line Items
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      id: "1",
      name: "",
      sku: "",
      quantity: 1,
      unit_price: 0,
      hsn_code: "",
      tax_rate: 0,
      total: 0,
    },
  ]);

  // Parcel Physical Details
  const [parcelType, setParcelType] = useState("Commercial Merchandise");
  const [description, setDescription] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [lengthCm, setLengthCm] = useState("");
  const [widthCm, setWidthCm] = useState("");
  const [heightCm, setHeightCm] = useState("");

  // Pre-Printed AWB Barcode Sticker State (§Business & Staff tags)
  const [manualAwb, setManualAwb] = useState("");
  const [awbDate, setAwbDate] = useState("");

  // Admin Specific Fields
  const [adminCourierId, setAdminCourierId] = useState("");
  const [adminShippingCharge, setAdminShippingCharge] = useState("");

  // Sync customer details when passed from admin picker
  useEffect(() => {
    if (customerName && !senderName) setSenderName(customerName);
    if (customerMobile && !senderMobile) setSenderMobile(customerMobile);
    if (customerEmail && !senderEmail) setSenderEmail(customerEmail);
  }, [customerName, customerMobile, customerEmail]);

  // Fetch configured exchange rate from settings
  useEffect(() => {
    async function loadRate() {
      try {
        const res = await fetch("/api/admin/settings");
        if (res.ok) {
          const data = await res.json();
          if (data.settings?.pricing?.usd_to_inr_rate) {
            setExchangeRate(Number(data.settings.pricing.usd_to_inr_rate));
          }
        }
      } catch (e) {
        // Fallback default is 84.0
      }
    }
    loadRate();
  }, []);

  // Set today's date for invoice and AWB sticker by default
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setInvoiceDate(today);
    setAwbDate(today);
  }, []);

  // Available states for selected receiver country
  const receiverStatesList = useMemo(() => {
    return getStatesForCountry(receiverCountry) || [];
  }, [receiverCountry]);

  // Clear errors dynamically as user types
  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Indian Pincode Auto-Lookup for Sender
  useEffect(() => {
    const pin = senderPincode.replace(/\D/g, "");
    if (pin.length === 6) {
      const lookupPin = async () => {
        try {
          const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
          if (res.ok) {
            const data = await res.json();
            if (data && data[0]?.Status === "Success" && data[0]?.PostOffice?.length > 0) {
              const po = data[0].PostOffice[0];
              if (!senderDistrict && po.District) setSenderDistrict(po.District);
              if (!senderCity && (po.Block || po.District || po.Name)) {
                setSenderCity(po.Block !== "NA" ? po.Block : po.District);
              }
              if (!senderState && po.State) {
                const matched = INDIAN_STATES_AND_UTS.find(
                  (s) => s.toLowerCase() === po.State.toLowerCase()
                );
                if (matched) setSenderState(matched);
                else setSenderState(po.State);
              }
            }
          }
        } catch (e) {
          // Non-blocking
        }
      };
      lookupPin();
    }
  }, [senderPincode]);

  // Auto-fill sender from address book selection
  const handleSelectSenderAddress = (addrId: string) => {
    setSelectedSenderAddrId(addrId);
    if (!addrId) return;
    const addr = savedAddresses.find((a) => a.id === addrId);
    if (addr) {
      if (addr.contact_name) setSenderName(addr.contact_name);
      if (addr.contact_mobile) setSenderMobile(addr.contact_mobile);
      if (addr.contact_email) setSenderEmail(addr.contact_email);
      setSenderAddress1(addr.address || "");
      if (addr.city) setSenderCity(addr.city);
      if (addr.district) setSenderDistrict(addr.district);
      if (addr.state) setSenderState(addr.state);
      if (addr.pincode) setSenderPincode(addr.pincode);

      setErrors((prev) => {
        const next = { ...prev };
        delete next.senderName;
        delete next.senderMobile;
        delete next.senderAddress1;
        delete next.senderCity;
        delete next.senderState;
        delete next.senderPincode;
        return next;
      });
    }
  };

  // Auto-fill receiver from address book selection
  const handleSelectReceiverAddress = (addrId: string) => {
    setSelectedReceiverAddrId(addrId);
    if (!addrId) return;
    const addr = savedAddresses.find((a) => a.id === addrId);
    if (addr) {
      if (addr.contact_name) setReceiverName(addr.contact_name);
      if (addr.contact_mobile) setReceiverMobile(addr.contact_mobile);
      if (addr.contact_email) setReceiverEmail(addr.contact_email);
      if (addr.country) setReceiverCountry(addr.country);
      setReceiverAddress1(addr.address || "");
      if (addr.city) setReceiverCity(addr.city);
      if (addr.state) setReceiverState(addr.state);
      if (addr.pincode) setReceiverPincode(addr.pincode);

      setErrors((prev) => {
        const next = { ...prev };
        delete next.receiverName;
        delete next.receiverMobile;
        delete next.receiverPincode;
        delete next.receiverCountry;
        delete next.receiverState;
        delete next.receiverCity;
        delete next.receiverAddress1;
        return next;
      });
    }
  };

  // Line item manipulation
  const handleLineItemChange = (index: number, field: keyof LineItem, value: any) => {
    setLineItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };
      const qty = field === "quantity" ? Number(value) : item.quantity;
      const price = field === "unit_price" ? Number(value) : item.unit_price;
      item.total = Math.round(qty * price * 100) / 100;
      updated[index] = item;
      return updated;
    });
    clearError("lineItems");
  };

  const addLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: Math.random().toString(),
        name: "",
        sku: "",
        quantity: 1,
        unit_price: 0,
        hsn_code: "",
        tax_rate: 0,
        total: 0,
      },
    ]);
  };

  const removeLineItem = (index: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Total declared value calculated across line items
  const totalDeclaredValue = useMemo(() => {
    return lineItems.reduce((acc, item) => acc + (item.total || 0), 0);
  }, [lineItems]);

  const totalDeclaredInrEquivalent = useMemo(() => {
    if (currency === "USD") {
      return Math.round(totalDeclaredValue * exchangeRate);
    }
    return Math.round(totalDeclaredValue);
  }, [totalDeclaredValue, currency, exchangeRate]);

  // Volumetric weight
  const volumetricWeightKg = useMemo(() => {
    const l = parseFloat(lengthCm) || 0;
    const w = parseFloat(widthCm) || 0;
    const h = parseFloat(heightCm) || 0;
    if (l > 0 && w > 0 && h > 0) {
      return ((l * w * h) / 5000).toFixed(2);
    }
    return null;
  }, [lengthCm, widthCm, heightCm]);

  // ----------------------------------------------------
  // UNIFIED 4-PART FORM VALIDATION LOGIC
  // ----------------------------------------------------
  const validateAll = (): boolean => {
    const newErrors: Record<string, string> = {};

    // PART 1: SENDER DETAILS VALIDATION
    if (!senderName.trim()) {
      newErrors.senderName = "Sender full name is required";
    } else if (senderName.trim().length < 2) {
      newErrors.senderName = "Please enter a valid sender name (min 2 characters)";
    }

    const mobileClean = senderMobile.replace(/\D/g, "");
    if (!mobileClean) {
      newErrors.senderMobile = "Sender mobile number is required";
    } else if (!/^[6-9]\d{9}$/.test(mobileClean)) {
      newErrors.senderMobile = "Enter a valid 10-digit Indian mobile number (starts with 6-9)";
    }

    if (senderEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      newErrors.senderEmail = "Please enter a valid email address";
    }

    if (!senderAddress1.trim()) {
      newErrors.senderAddress1 = "Pickup street address is required";
    } else if (senderAddress1.trim().length < 5) {
      newErrors.senderAddress1 = "Please enter a complete street address (min 5 characters)";
    }

    if (!senderCity.trim()) {
      newErrors.senderCity = "City is required";
    }

    if (!senderState.trim()) {
      newErrors.senderState = "Please select a State / UT";
    }

    const pinClean = senderPincode.replace(/\D/g, "");
    if (!pinClean) {
      newErrors.senderPincode = "Pincode is required";
    } else if (!/^\d{6}$/.test(pinClean)) {
      newErrors.senderPincode = "Enter a valid 6-digit Indian pincode";
    }

    // PART 2: RECEIVER DETAILS VALIDATION
    if (!receiverName.trim()) {
      newErrors.receiverName = "Recipient contact name is required";
    } else if (receiverName.trim().length < 2) {
      newErrors.receiverName = "Please enter a valid recipient name (min 2 characters)";
    }

    const phoneClean = receiverMobile.replace(/[^\d+]/g, "");
    if (!phoneClean || phoneClean.length < 5) {
      newErrors.receiverMobile = "Enter a valid recipient phone number with country code";
    }

    if (receiverEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(receiverEmail.trim())) {
      newErrors.receiverEmail = "Please enter a valid email address";
    }

    if (!receiverPincode.trim()) {
      newErrors.receiverPincode = "Postal / ZIP Code is required";
    } else if (receiverPincode.trim().length < 3) {
      newErrors.receiverPincode = "Enter a valid postal / ZIP code";
    }

    if (!receiverCountry.trim()) {
      newErrors.receiverCountry = "Destination country is required";
    }

    if (!receiverState.trim()) {
      newErrors.receiverState = "State / Province / Region is required";
    }

    if (!receiverCity.trim()) {
      newErrors.receiverCity = "City is required";
    }

    if (!receiverAddress1.trim()) {
      newErrors.receiverAddress1 = "Address Line 1 is required";
    } else if (receiverAddress1.trim().length < 5) {
      newErrors.receiverAddress1 = "Please enter a complete destination street address (min 5 characters)";
    }

    // PART 3: PARCEL & CUSTOMS ITEMS VALIDATION
    if (!description.trim()) {
      newErrors.description = "Package description is required";
    } else if (description.trim().length < 3) {
      newErrors.description = "Please enter a brief description (min 3 characters)";
    }

    const wt = parseFloat(weightKg);
    if (!weightKg || isNaN(wt) || wt <= 0) {
      newErrors.weightKg = "Enter a valid package weight in kg (e.g. 1.5)";
    }

    const l = parseFloat(lengthCm);
    if (!lengthCm || isNaN(l) || l <= 0) {
      newErrors.lengthCm = "Enter length in cm";
    }

    const w = parseFloat(widthCm);
    if (!widthCm || isNaN(w) || w <= 0) {
      newErrors.widthCm = "Enter width in cm";
    }

    const h = parseFloat(heightCm);
    if (!heightCm || isNaN(h) || h <= 0) {
      newErrors.heightCm = "Enter height in cm";
    }

    const validItems = lineItems.filter(
      (i) => i.name.trim().length > 0 && i.quantity > 0 && i.unit_price > 0
    );
    if (validItems.length === 0) {
      newErrors.lineItems =
        "Please enter at least one line item with description, quantity, and unit price greater than 0.";
    }

    // PART 4: REVIEW / ADMIN STEP VALIDATION
    if (isAdminMode && adminShippingCharge) {
      const chargeNum = parseFloat(adminShippingCharge);
      if (isNaN(chargeNum) || chargeNum < 0) {
        newErrors.adminShippingCharge = "Enter a valid non-negative shipping charge";
      }
    }

    setErrors(newErrors);

    // Auto-scroll to first invalid input field if any
    const firstErrorKey = Object.keys(newErrors)[0];
    if (firstErrorKey) {
      const el = document.querySelector(`[name="${firstErrorKey}"], #${firstErrorKey}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        (el as HTMLElement).focus?.();
      }
    }

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!validateAll()) {
      return;
    }

    setIsSubmitting(true);
    setApiError(null);

    try {
      const validItems = lineItems.filter((i) => i.name.trim().length > 0);
      const declaredSmallestUnit = Math.round(totalDeclaredValue * 100);

      const payload = {
        shipment_mode: "INTERNATIONAL",
        currency: currency,
        exchange_rate: exchangeRate,
        customer_name: customerName || senderName,
        customer_mobile: customerMobile || senderMobile,

        sender_name: senderName.trim(),
        sender_mobile: senderMobile.trim(),
        sender_email: senderEmail.trim() || undefined,
        sender_country: senderCountry.trim(),
        sender_address: senderAddress1.trim(),
        sender_city: senderCity.trim(),
        sender_district: senderDistrict.trim() || undefined,
        sender_state: senderState.trim(),
        sender_pincode: senderPincode.trim(),

        receiver_name: receiverName.trim(),
        receiver_mobile: receiverMobile.trim(),
        receiver_email: receiverEmail.trim() || undefined,
        receiver_country: receiverCountry.trim(),
        receiver_address: receiverAddress1.trim(),
        receiver_city: receiverCity.trim(),
        receiver_state: receiverState.trim(),
        receiver_pincode: receiverPincode.trim(),

        invoice_number: invoiceNumber.trim() || undefined,
        invoice_date: invoiceDate.trim() || undefined,
        service_type: serviceType,
        ioss_number: iossNumber.trim() || undefined,
        line_items: validItems,

        parcel_type: parcelType,
        description: description.trim(),
        submitted_weight_grams: Math.round(parseFloat(weightKg) * 1000),
        submitted_length_cm: Math.round(parseFloat(lengthCm || "15")),
        submitted_width_cm: Math.round(parseFloat(widthCm || "15")),
        submitted_height_cm: Math.round(parseFloat(heightCm || "15")),
        declared_value_paise: declaredSmallestUnit,

        // Pre-Printed AWB Sticker & Dispatch Date (§Business / Admin)
        manual_awb: manualAwb.trim() || undefined,
        awb_date: awbDate.trim() || undefined,

        payment_type: "PREPAID",
        cod_amount_paise: 0,

        save_sender_address: saveSenderAddress,
        sender_address_label: senderAddressLabel.trim() || `${senderCity} Pickup`,
        save_receiver_address: saveReceiverAddress,
        receiver_address_label: receiverAddressLabel.trim() || `${receiverName} (${receiverCountry})`,
      };

      const res = await fetch("/api/bookings/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.error || "Failed to create international booking.");
      }

      const booking = resData.booking;
      setCreatedBooking(booking);

      // If in admin mode and a courier is selected with shipping charge, approve immediately
      if (isAdminMode && adminCourierId) {
        const chargeNum = parseFloat(adminShippingCharge || "0");
        const chargeSmallestUnit = Math.round(chargeNum * 100);

        const reviewPayload = {
          action: "APPROVE",
          verified_weight_grams: Math.round(parseFloat(weightKg) * 1000),
          verified_length_cm: Math.round(parseFloat(lengthCm || "15")),
          verified_width_cm: Math.round(parseFloat(widthCm || "15")),
          verified_height_cm: Math.round(parseFloat(heightCm || "15")),
          shipping_charge_paise: chargeSmallestUnit,
          additional_charge_paise: 0,
          discount_paise: 0,
          tax_paise: 0,
          courier_partner_id: adminCourierId,
        };

        const reviewRes = await fetch(`/api/admin/bookings/${booking.id}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(reviewPayload),
        });

        if (reviewRes.ok) {
          const reviewData = await reviewRes.json();
          if (reviewData.shipment?.awb) {
            setCreatedAwb(reviewData.shipment.awb);
          }
        }
      }

      setIsSuccess(true);
      if (onSuccess) {
        onSuccess(booking, createdAwb);
      }
    } catch (err: any) {
      setApiError(err.message || "An unexpected error occurred while placing international booking.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // SUCCESS CONFIRMATION SCREEN
  if (isSuccess && createdBooking) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6 animate-in fade-in-50">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            International Booking Request Created
          </span>
          <h1 className="text-3xl font-extrabold text-[#030164]">
            Booking #{createdBooking.booking_number}
          </h1>
          {createdAwb && (
            <p className="font-mono text-sm font-bold text-[#2563EB]">
              AWB: {createdAwb}
            </p>
          )}
          {manualAwb && (
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg my-1">
              <Barcode className="w-3.5 h-3.5 text-emerald-700" />
              <span>Pre-Printed Tag AWB: {manualAwb} ({awbDate || "Today"})</span>
            </div>
          )}
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            Your international consignment to <strong>{receiverCountry}</strong> has been registered.
            Customs documentation and export dispatch are queued for processing.
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900 text-left space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-[#030164]">
            <AlertCircle className="w-4 h-4 text-[#2563EB]" /> Next Steps:
          </div>
          <p>1. Our customs desk will verify international documentation and invoice values.</p>
          <p>2. You will receive an SMS/WhatsApp notification with courier pickup & flight tracking details.</p>
        </div>

        <div className="flex flex-wrap justify-center gap-4 pt-4">
          {isAdminMode ? (
            <>
              <Link href="/admin/bookings">
                <Button variant="outline" size="md">
                  All Bookings
                </Button>
              </Link>
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setIsSuccess(false);
                  setErrors({});
                  setCreatedBooking(null);
                  setCreatedAwb(null);
                }}
              >
                Create Another Booking
              </Button>
            </>
          ) : (
            <>
              <Link href={`/track?booking_id=${createdBooking.booking_number}`}>
                <Button variant="primary" size="md" className="bg-[#2563EB] hover:bg-[#1d4ed8] text-white">
                  Track Consignment
                </Button>
              </Link>
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setIsSuccess(false);
                  setErrors({});
                  setCreatedBooking(null);
                  setCreatedAwb(null);
                }}
              >
                Book Another Parcel
              </Button>
              <Link href="/customer">
                <Button variant="ghost" size="md">
                  Go to Customer Portal
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // UNIFIED SINGLE-WINDOW COCKPIT BOOKING FORM
  // ----------------------------------------------------
  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} noValidate>
        <Card className="bg-surface-base rounded-2xl border border-border-default shadow-md overflow-hidden transition-all">
          {/* ============================================================== */}
          {/* TOP COMPACT BAR: PRE-PRINTED AWB, ADMIN CONTROLS & CURRENCY */}
          {/* ============================================================== */}
          <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#06122C]/[0.03] via-slate-50 to-emerald-50/40 border-b border-border-default flex flex-wrap items-center justify-between gap-2.5">
            {/* Left: Pre-Printed AWB Barcode & Dispatch Date */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-emerald-50/90 border border-emerald-200/90 rounded-lg px-2 py-1">
                <span
                  className="w-5 h-5 rounded bg-emerald-600 text-white flex items-center justify-center shrink-0"
                  title="Pre-Printed AWB Sticker & Dispatch Date (Optional)"
                >
                  <Barcode className="w-3 h-3" />
                </span>
                <input
                  type="text"
                  name="manualAwb"
                  id="manualAwb"
                  value={manualAwb}
                  onChange={(e) => setManualAwb(e.target.value.toUpperCase())}
                  placeholder="Pre-Printed AWB (Optional)"
                  title="Physical barcode sticker number affixed on parcel"
                  className="h-7 w-36 sm:w-44 px-2 text-[11px] font-mono font-semibold bg-white border border-emerald-300/80 rounded focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-800 placeholder:font-sans placeholder:text-slate-400"
                />
                <input
                  type="date"
                  name="awbDate"
                  id="awbDate"
                  value={awbDate}
                  onChange={(e) => setAwbDate(e.target.value)}
                  title="AWB Sticker / Dispatch Date"
                  className="h-7 px-1.5 text-[11px] bg-white border border-emerald-300/80 rounded focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-700"
                />
              </div>

              {/* Admin-only Carrier & Charge Controls inline */}
              {isAdminMode && (
                <div className="flex flex-wrap items-center gap-2 bg-blue-50/70 border border-blue-200/80 rounded-lg px-2 py-1">
                  <div className="flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#030164] shrink-0" />
                    <select
                      value={adminCourierId}
                      onChange={(e) => setAdminCourierId(e.target.value)}
                      title="Assign Carrier (Optional)"
                      className="h-7 px-2 text-[11px] font-medium bg-white border border-blue-200 rounded text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#030164]"
                    >
                      <option value="">Carrier: Allocate Later</option>
                      {adminCouriers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center rounded border border-blue-200 bg-white overflow-hidden h-7">
                    <span className="px-1.5 text-[10px] font-bold bg-slate-100 border-r border-blue-200 text-[#030164] h-full flex items-center">
                      {currency === "USD" ? "$" : "₹"}
                    </span>
                    <input
                      type="number"
                      name="adminShippingCharge"
                      id="adminShippingCharge"
                      step="0.01"
                      min="0"
                      value={adminShippingCharge}
                      onChange={(e) => {
                        setAdminShippingCharge(e.target.value);
                        clearError("adminShippingCharge");
                      }}
                      placeholder={currency === "USD" ? "Freight ($)" : "Freight (₹)"}
                      title="Admin Shipping Charge"
                      className="w-24 h-full px-2 text-[11px] font-mono text-slate-800 bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right: Currency Switcher Pill */}
            <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-lg border border-border-default shadow-2xs">
              <DollarSign className="w-3.5 h-3.5 text-[#2563EB]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Currency:
              </span>
              <div className="inline-flex rounded-md bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setCurrency("USD")}
                  className={`px-2 py-0.5 text-[11px] font-bold rounded transition-all cursor-pointer ${
                    currency === "USD"
                      ? "bg-[#030164] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  USD ($)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("INR")}
                  className={`px-2 py-0.5 text-[11px] font-bold rounded transition-all cursor-pointer ${
                    currency === "INR"
                      ? "bg-[#030164] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  INR (₹)
                </button>
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 3-COLUMN SINGLE-WINDOW WORKSPACE GRID */}
          {/* ============================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border-default">
            {/* ------------------------------------------------------------ */}
            {/* COLUMN 1 (4/12): SENDER INFORMATION (Origin: India) */}
            {/* ------------------------------------------------------------ */}
            <div className="lg:col-span-4 flex flex-col">
              <div className="px-3.5 py-2 bg-surface-subtle border-b border-border-default flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-[#030164] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                    1
                  </span>
                  <h3 className="text-xs font-bold text-text-primary flex items-center gap-1.5 truncate">
                    <User className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                    <span className="truncate">Sender (Origin: India)</span>
                  </h3>
                </div>

                {savedAddresses.length > 0 && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={selectedSenderAddrId}
                      onChange={(e) => handleSelectSenderAddress(e.target.value)}
                      title="Choose from Saved Pickup Addresses"
                      className="h-6 max-w-[145px] px-1.5 text-[10px] font-semibold bg-white border border-blue-200 rounded text-[#030164] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    >
                      <option value="">Saved Addresses ({savedAddresses.length})</option>
                      {savedAddresses.map((addr) => (
                        <option key={addr.id} value={addr.id}>
                          {addr.label} {addr.is_default ? "★" : ""} ({addr.pincode || addr.city})
                        </option>
                      ))}
                    </select>
                    {!isAdminMode && (
                      <Link
                        href="/customer/addresses"
                        target="_blank"
                        className="text-[10px] font-semibold text-[#2563EB] hover:underline"
                        title="Manage Address Book"
                      >
                        ↗
                      </Link>
                    )}
                  </div>
                )}
              </div>

              <div className="p-3.5 space-y-2.5 flex-1">
                {selectedSenderAddrId && (
                  <div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span>Auto-filled from Address Book</span>
                  </div>
                )}

                {/* Sender Name */}
                <div>
                  <label htmlFor="senderName" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                    Sender Full Name <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="senderName"
                    name="senderName"
                    type="text"
                    value={senderName}
                    onChange={(e) => {
                      setSenderName(e.target.value);
                      clearError("senderName");
                    }}
                    placeholder="e.g. Ramesh Sharma"
                    className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                      errors.senderName
                        ? "border-status-danger focus:ring-status-danger"
                        : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                    }`}
                    required
                  />
                  {errors.senderName && (
                    <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.senderName}</p>
                  )}
                </div>

                {/* Mobile & Email */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="senderMobile" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Mobile (10-digit) <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="senderMobile"
                      name="senderMobile"
                      type="tel"
                      maxLength={10}
                      value={senderMobile}
                      onChange={(e) => {
                        setSenderMobile(e.target.value);
                        clearError("senderMobile");
                      }}
                      placeholder="e.g. 9876543210"
                      className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.senderMobile
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                    {errors.senderMobile && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.senderMobile}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="senderEmail" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Sender Email
                    </label>
                    <input
                      id="senderEmail"
                      name="senderEmail"
                      type="email"
                      value={senderEmail}
                      onChange={(e) => {
                        setSenderEmail(e.target.value);
                        clearError("senderEmail");
                      }}
                      placeholder="sender@example.com"
                      className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.senderEmail
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                    />
                    {errors.senderEmail && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.senderEmail}</p>
                    )}
                  </div>
                </div>

                {/* Pickup Street Address */}
                <div>
                  <label htmlFor="senderAddress1" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                    Pickup Street Address <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="senderAddress1"
                    name="senderAddress1"
                    type="text"
                    value={senderAddress1}
                    onChange={(e) => {
                      setSenderAddress1(e.target.value);
                      clearError("senderAddress1");
                    }}
                    placeholder="Plot/Flat number, building, street address"
                    className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                      errors.senderAddress1
                        ? "border-status-danger focus:ring-status-danger"
                        : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                    }`}
                    required
                  />
                  {errors.senderAddress1 && (
                    <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.senderAddress1}</p>
                  )}
                </div>

                {/* Pincode & City */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="senderPincode" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Pincode <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="senderPincode"
                      name="senderPincode"
                      type="text"
                      maxLength={6}
                      value={senderPincode}
                      onChange={(e) => {
                        setSenderPincode(e.target.value);
                        clearError("senderPincode");
                      }}
                      placeholder="6-digit pincode"
                      className={`w-full h-8 px-2.5 text-xs font-mono bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.senderPincode
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                    {errors.senderPincode && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.senderPincode}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="senderCity" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      City <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="senderCity"
                      name="senderCity"
                      type="text"
                      value={senderCity}
                      onChange={(e) => {
                        setSenderCity(e.target.value);
                        clearError("senderCity");
                      }}
                      placeholder="City"
                      className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.senderCity
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                    {errors.senderCity && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.senderCity}</p>
                    )}
                  </div>
                </div>

                {/* District & State */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="senderDistrict" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      District
                    </label>
                    <input
                      id="senderDistrict"
                      name="senderDistrict"
                      type="text"
                      value={senderDistrict}
                      onChange={(e) => setSenderDistrict(e.target.value)}
                      placeholder="District"
                      className="w-full h-8 px-2.5 text-xs bg-surface-base border border-border-default rounded-lg focus:outline-none focus:border-[#030164] focus:ring-1 focus:ring-[#030164] transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="senderState" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      State / UT <span className="text-status-danger">*</span>
                    </label>
                    <select
                      id="senderState"
                      name="senderState"
                      value={senderState}
                      onChange={(e) => {
                        setSenderState(e.target.value);
                        clearError("senderState");
                      }}
                      className={`w-full h-8 px-2 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.senderState
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                    >
                      <option value="">Select State / UT</option>
                      {INDIAN_STATES_AND_UTS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    {errors.senderState && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.senderState}</p>
                    )}
                  </div>
                </div>

                {/* Save Sender Address Toggle */}
                <div className="pt-1.5 border-t border-slate-100 space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-text-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveSenderAddress}
                      onChange={(e) => setSaveSenderAddress(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-[#030164] focus:ring-[#030164] border-border-default"
                    />
                    <span className="flex items-center gap-1">
                      <BookmarkCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                      Save pickup address to Address Book
                    </span>
                  </label>
                  {saveSenderAddress && (
                    <input
                      type="text"
                      value={senderAddressLabel}
                      onChange={(e) => setSenderAddressLabel(e.target.value)}
                      placeholder="Label e.g. Head Office, Jaipur Hub"
                      className="w-full h-7 px-2 text-[11px] bg-surface-subtle border border-border-default rounded-md focus:outline-none focus:ring-1 focus:ring-[#030164]"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* ------------------------------------------------------------ */}
            {/* COLUMN 2 (4/12): RECEIVER & DESTINATION INFORMATION */}
            {/* ------------------------------------------------------------ */}
            <div className="lg:col-span-4 flex flex-col">
              <div className="px-3.5 py-2 bg-surface-subtle border-b border-border-default flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-[#030164] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                    2
                  </span>
                  <h3 className="text-xs font-bold text-text-primary flex items-center gap-1.5 truncate">
                    <Globe className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                    <span className="truncate">Receiver &amp; Destination</span>
                  </h3>
                </div>

                {savedAddresses.length > 0 && (
                  <select
                    value={selectedReceiverAddrId}
                    onChange={(e) => handleSelectReceiverAddress(e.target.value)}
                    title="Choose from Saved Recipients"
                    className="h-6 max-w-[145px] px-1.5 text-[10px] font-semibold bg-white border border-blue-200 rounded text-[#030164] focus:outline-none focus:ring-1 focus:ring-[#2563EB] shrink-0"
                  >
                    <option value="">Saved Recipients ({savedAddresses.length})</option>
                    {savedAddresses.map((addr) => (
                      <option key={addr.id} value={addr.id}>
                        {addr.label} {addr.is_default ? "★" : ""} ({addr.country || addr.city})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="p-3.5 space-y-2.5 flex-1">
                {selectedReceiverAddrId && (
                  <div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span>Auto-filled from Address Book</span>
                  </div>
                )}

                {/* Recipient Name */}
                <div>
                  <label htmlFor="receiverName" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                    Recipient Full / Company Name <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="receiverName"
                    name="receiverName"
                    type="text"
                    value={receiverName}
                    onChange={(e) => {
                      setReceiverName(e.target.value);
                      clearError("receiverName");
                    }}
                    placeholder="e.g. John Doe / Global Tech Inc."
                    className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                      errors.receiverName
                        ? "border-status-danger focus:ring-status-danger"
                        : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                    }`}
                    required
                  />
                  {errors.receiverName && (
                    <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.receiverName}</p>
                  )}
                </div>

                {/* Phone & Email */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="receiverMobile" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Phone (with Code) <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="receiverMobile"
                      name="receiverMobile"
                      type="tel"
                      value={receiverMobile}
                      onChange={(e) => {
                        setReceiverMobile(e.target.value);
                        clearError("receiverMobile");
                      }}
                      placeholder="e.g. +1 415 555 2671"
                      className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.receiverMobile
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                    {errors.receiverMobile && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.receiverMobile}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="receiverEmail" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Recipient Email
                    </label>
                    <input
                      id="receiverEmail"
                      name="receiverEmail"
                      type="email"
                      value={receiverEmail}
                      onChange={(e) => {
                        setReceiverEmail(e.target.value);
                        clearError("receiverEmail");
                      }}
                      placeholder="recipient@company.com"
                      className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.receiverEmail
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                    />
                    {errors.receiverEmail && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.receiverEmail}</p>
                    )}
                  </div>
                </div>

                {/* Delivery Street Address */}
                <div>
                  <label htmlFor="receiverAddress1" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                    Delivery Street Address <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="receiverAddress1"
                    name="receiverAddress1"
                    type="text"
                    value={receiverAddress1}
                    onChange={(e) => {
                      setReceiverAddress1(e.target.value);
                      clearError("receiverAddress1");
                    }}
                    placeholder="Building/House number, Street name, Avenue"
                    className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                      errors.receiverAddress1
                        ? "border-status-danger focus:ring-status-danger"
                        : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                    }`}
                    required
                  />
                  {errors.receiverAddress1 && (
                    <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.receiverAddress1}</p>
                  )}
                </div>

                {/* Country & City */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="receiverCountry" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Destination Country <span className="text-status-danger">*</span>
                    </label>
                    <select
                      id="receiverCountry"
                      name="receiverCountry"
                      value={receiverCountry}
                      onChange={(e) => {
                        setReceiverCountry(e.target.value);
                        setReceiverState("");
                        clearError("receiverCountry");
                      }}
                      className={`w-full h-8 px-2 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.receiverCountry
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c.code} value={c.name}>
                          {c.name} ({c.phoneCode})
                        </option>
                      ))}
                    </select>
                    {errors.receiverCountry && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.receiverCountry}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="receiverCity" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Destination City <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="receiverCity"
                      name="receiverCity"
                      type="text"
                      value={receiverCity}
                      onChange={(e) => {
                        setReceiverCity(e.target.value);
                        clearError("receiverCity");
                      }}
                      placeholder="e.g. San Francisco, London"
                      className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.receiverCity
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                    {errors.receiverCity && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.receiverCity}</p>
                    )}
                  </div>
                </div>

                {/* State / Province & Postal Code */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="receiverState" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      State / Province <span className="text-status-danger">*</span>
                    </label>
                    {receiverStatesList.length > 0 ? (
                      <select
                        id="receiverState"
                        name="receiverState"
                        value={receiverState}
                        onChange={(e) => {
                          setReceiverState(e.target.value);
                          clearError("receiverState");
                        }}
                        className={`w-full h-8 px-2 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                          errors.receiverState
                            ? "border-status-danger focus:ring-status-danger"
                            : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                        }`}
                      >
                        <option value="">Select Province / State</option>
                        {receiverStatesList.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="receiverState"
                        name="receiverState"
                        type="text"
                        value={receiverState}
                        onChange={(e) => {
                          setReceiverState(e.target.value);
                          clearError("receiverState");
                        }}
                        placeholder="e.g. California, Ontario"
                        className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                          errors.receiverState
                            ? "border-status-danger focus:ring-status-danger"
                            : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                        }`}
                        required
                      />
                    )}
                    {errors.receiverState && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.receiverState}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="receiverPincode" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Postal / ZIP Code <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="receiverPincode"
                      name="receiverPincode"
                      type="text"
                      value={receiverPincode}
                      onChange={(e) => {
                        setReceiverPincode(e.target.value);
                        clearError("receiverPincode");
                      }}
                      placeholder="e.g. 94103, SW1A 1AA"
                      className={`w-full h-8 px-2.5 text-xs font-mono bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                        errors.receiverPincode
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                    {errors.receiverPincode && (
                      <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.receiverPincode}</p>
                    )}
                  </div>
                </div>

                {/* Save Receiver Address Toggle */}
                <div className="pt-1.5 border-t border-slate-100 space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-text-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveReceiverAddress}
                      onChange={(e) => setSaveReceiverAddress(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-[#030164] focus:ring-[#030164] border-border-default"
                    />
                    <span className="flex items-center gap-1">
                      <BookmarkCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                      Save recipient address to Address Book
                    </span>
                  </label>
                  {saveReceiverAddress && (
                    <input
                      type="text"
                      value={receiverAddressLabel}
                      onChange={(e) => setReceiverAddressLabel(e.target.value)}
                      placeholder="Label e.g. US Client, London Office"
                      className="w-full h-7 px-2 text-[11px] bg-surface-subtle border border-border-default rounded-md focus:outline-none focus:ring-1 focus:ring-[#030164]"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* ------------------------------------------------------------ */}
            {/* COLUMN 3 (4/12): PARCEL SPECS, CUSTOMS & LINE ITEMS */}
            {/* ------------------------------------------------------------ */}
            <div className="lg:col-span-4 flex flex-col">
              <div className="px-3.5 py-2 bg-surface-subtle border-b border-border-default flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-[#030164] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                    3
                  </span>
                  <h3 className="text-xs font-bold text-text-primary flex items-center gap-1.5 truncate">
                    <Package className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                    <span className="truncate">Parcel, Customs &amp; Invoice</span>
                  </h3>
                </div>
                <span
                  className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded shrink-0"
                  title="Estimated Volumetric Weight (L×W×H / 5000)"
                >
                  Vol: {volumetricWeightKg ? `${volumetricWeightKg} kg` : "0.00 kg"}
                </span>
              </div>

              <div className="p-3.5 space-y-2.5 flex-1">
                {/* Service Level & Category */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Service Level <span className="text-status-danger">*</span>
                    </label>
                    <select
                      value={serviceType}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="w-full h-8 px-2 text-[11px] font-medium bg-surface-base border border-border-default rounded-lg focus:outline-none focus:border-[#030164] focus:ring-1 focus:ring-[#030164]"
                    >
                      <option value="Express Worldwide (3-5 Days)">Express Worldwide (3-5d)</option>
                      <option value="Priority Air Freight (2-4 Days)">Priority Air Freight (2-4d)</option>
                      <option value="Economy Air Cargo (5-8 Days)">Economy Air Cargo (5-8d)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-text-primary mb-0.5">
                      Category <span className="text-status-danger">*</span>
                    </label>
                    <select
                      value={parcelType}
                      onChange={(e) => setParcelType(e.target.value)}
                      className="w-full h-8 px-2 text-[11px] font-medium bg-surface-base border border-border-default rounded-lg focus:outline-none focus:border-[#030164] focus:ring-1 focus:ring-[#030164]"
                    >
                      <option value="Commercial Merchandise">Commercial Merchandise</option>
                      <option value="Documents / Legal Files">Documents / Legal Files</option>
                      <option value="Commercial Samples">Commercial Samples (NCV)</option>
                      <option value="Personal Effects">Personal Effects</option>
                      <option value="Gift Consignment">Gift Consignment</option>
                    </select>
                  </div>
                </div>

                {/* Weight & Dimensions (4-col compact row) */}
                <div className="grid grid-cols-4 gap-1.5">
                  <div>
                    <label htmlFor="weightKg" className="block text-[10px] font-semibold text-text-primary mb-0.5">
                      Weight (kg) <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="weightKg"
                      name="weightKg"
                      type="number"
                      step="0.01"
                      min="0.1"
                      value={weightKg}
                      onChange={(e) => {
                        setWeightKg(e.target.value);
                        clearError("weightKg");
                      }}
                      placeholder="1.5"
                      className={`w-full h-8 px-2 text-xs font-mono bg-surface-base border rounded-lg focus:outline-none focus:ring-1 ${
                        errors.weightKg
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="lengthCm" className="block text-[10px] font-semibold text-text-primary mb-0.5">
                      L (cm) <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="lengthCm"
                      name="lengthCm"
                      type="number"
                      min="1"
                      value={lengthCm}
                      onChange={(e) => {
                        setLengthCm(e.target.value);
                        clearError("lengthCm");
                      }}
                      placeholder="25"
                      className={`w-full h-8 px-2 text-xs font-mono bg-surface-base border rounded-lg focus:outline-none focus:ring-1 ${
                        errors.lengthCm
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="widthCm" className="block text-[10px] font-semibold text-text-primary mb-0.5">
                      W (cm) <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="widthCm"
                      name="widthCm"
                      type="number"
                      min="1"
                      value={widthCm}
                      onChange={(e) => {
                        setWidthCm(e.target.value);
                        clearError("widthCm");
                      }}
                      placeholder="15"
                      className={`w-full h-8 px-2 text-xs font-mono bg-surface-base border rounded-lg focus:outline-none focus:ring-1 ${
                        errors.widthCm
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="heightCm" className="block text-[10px] font-semibold text-text-primary mb-0.5">
                      H (cm) <span className="text-status-danger">*</span>
                    </label>
                    <input
                      id="heightCm"
                      name="heightCm"
                      type="number"
                      min="1"
                      value={heightCm}
                      onChange={(e) => {
                        setHeightCm(e.target.value);
                        clearError("heightCm");
                      }}
                      placeholder="10"
                      className={`w-full h-8 px-2 text-xs font-mono bg-surface-base border rounded-lg focus:outline-none focus:ring-1 ${
                        errors.heightCm
                          ? "border-status-danger focus:ring-status-danger"
                          : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                      }`}
                      required
                    />
                  </div>
                </div>
                {(errors.weightKg || errors.lengthCm || errors.widthCm || errors.heightCm) && (
                  <p className="text-[10px] text-status-danger leading-tight">
                    {errors.weightKg || errors.lengthCm || errors.widthCm || errors.heightCm}
                  </p>
                )}

                {/* Invoice No, Date & IOSS (3-col compact row) */}
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-text-primary mb-0.5">
                      Invoice No.
                    </label>
                    <input
                      type="text"
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      placeholder="Auto / INV-01"
                      className="w-full h-8 px-2 text-[11px] bg-surface-base border border-border-default rounded-lg focus:outline-none focus:border-[#030164] focus:ring-1 focus:ring-[#030164]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-primary mb-0.5">
                      Invoice Date
                    </label>
                    <input
                      type="date"
                      value={invoiceDate}
                      onChange={(e) => setInvoiceDate(e.target.value)}
                      className="w-full h-8 px-1.5 text-[11px] bg-surface-base border border-border-default rounded-lg focus:outline-none focus:border-[#030164] focus:ring-1 focus:ring-[#030164]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-text-primary mb-0.5">
                      IOSS / VAT ID
                    </label>
                    <input
                      type="text"
                      value={iossNumber}
                      onChange={(e) => setIossNumber(e.target.value)}
                      placeholder="EU / UK Tax ID"
                      className="w-full h-8 px-2 text-[11px] bg-surface-base border border-border-default rounded-lg focus:outline-none focus:border-[#030164] focus:ring-1 focus:ring-[#030164]"
                    />
                  </div>
                </div>

                {/* Contents / Customs Description */}
                <div>
                  <label htmlFor="description" className="block text-[11px] font-semibold text-text-primary mb-0.5">
                    Detailed Contents / Customs Description <span className="text-status-danger">*</span>
                  </label>
                  <input
                    id="description"
                    name="description"
                    type="text"
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      clearError("description");
                    }}
                    placeholder="e.g. 5x Cotton T-Shirts, 2x Bluetooth Headphones"
                    className={`w-full h-8 px-2.5 text-xs bg-surface-base border rounded-lg focus:outline-none focus:ring-1 transition-colors ${
                      errors.description
                        ? "border-status-danger focus:ring-status-danger"
                        : "border-border-default focus:border-[#030164] focus:ring-[#030164]"
                    }`}
                    required
                  />
                  {errors.description && (
                    <p className="text-[10px] text-status-danger mt-0.5 leading-tight">{errors.description}</p>
                  )}
                </div>

                {/* Compact Itemized Commercial Line Items */}
                <div className="pt-1.5 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-text-primary flex items-center gap-1">
                      <FileText className="w-3 h-3 text-[#2563EB]" />
                      Commercial Line Items ({currency})
                    </span>
                    <button
                      type="button"
                      onClick={addLineItem}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-[#030164] bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Item
                    </button>
                  </div>

                  {errors.lineItems && (
                    <div className="px-2 py-1 bg-rose-50 border border-rose-200 rounded-md text-[10px] text-rose-700 flex items-center gap-1.5">
                      <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
                      <span>{errors.lineItems}</span>
                    </div>
                  )}

                  <div className="space-y-1.5 max-h-[126px] overflow-y-auto pr-0.5">
                    {lineItems.map((item, index) => (
                      <div
                        key={item.id}
                        className="p-1.5 bg-surface-subtle border border-border-default rounded-lg space-y-1"
                      >
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-mono text-text-muted w-3.5 shrink-0">
                            {index + 1}.
                          </span>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => handleLineItemChange(index, "name", e.target.value)}
                            placeholder="Product Description *"
                            className="flex-1 min-w-0 h-7 px-2 text-[11px] bg-white border border-border-default rounded focus:outline-none focus:ring-1 focus:ring-[#030164]"
                            required
                          />
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            title="Quantity"
                            onChange={(e) =>
                              handleLineItemChange(
                                index,
                                "quantity",
                                Math.max(1, parseInt(e.target.value) || 1)
                              )
                            }
                            className="w-11 h-7 px-1 text-[11px] font-bold text-center bg-white border border-border-default rounded focus:outline-none focus:ring-1 focus:ring-[#030164]"
                          />
                          <div className="relative w-20 shrink-0">
                            <span className="absolute left-1.5 top-1.5 text-[10px] font-bold text-text-muted">
                              {currency === "USD" ? "$" : "₹"}
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unit_price || ""}
                              title="Unit Price"
                              onChange={(e) =>
                                handleLineItemChange(index, "unit_price", parseFloat(e.target.value) || 0)
                              }
                              placeholder="0.00"
                              className="w-full h-7 pl-4 pr-1 text-[11px] font-mono text-right bg-white border border-border-default rounded focus:outline-none focus:ring-1 focus:ring-[#030164]"
                            />
                          </div>
                          <span className="text-[11px] font-mono font-bold text-[#030164] w-14 text-right shrink-0 whitespace-nowrap">
                            {currency === "USD" ? `$${item.total.toFixed(2)}` : `₹${item.total.toLocaleString()}`}
                          </span>
                          {lineItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeLineItem(index)}
                              className="text-text-muted hover:text-rose-600 p-0.5 rounded transition-colors shrink-0 cursor-pointer"
                              title="Delete line item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-1 pl-4">
                          <input
                            type="text"
                            value={item.sku}
                            onChange={(e) => handleLineItemChange(index, "sku", e.target.value)}
                            placeholder="SKU / Ref"
                            className="h-6 px-1.5 text-[10px] font-mono bg-white border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-[#030164]"
                          />
                          <input
                            type="text"
                            value={item.hsn_code}
                            onChange={(e) => handleLineItemChange(index, "hsn_code", e.target.value)}
                            placeholder="HSN Code"
                            className="h-6 px-1.5 text-[10px] font-mono bg-white border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-[#030164]"
                          />
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={item.tax_rate || ""}
                            onChange={(e) =>
                              handleLineItemChange(index, "tax_rate", parseFloat(e.target.value) || 0)
                            }
                            placeholder="Tax %"
                            className="h-6 px-1.5 text-[10px] bg-white border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-[#030164]"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* VALIDATION / API ERROR ALERT STRIP */}
          {/* ============================================================== */}
          {(Object.keys(errors).length > 0 || apiError) && (
            <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs text-rose-800 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                {apiError ? (
                  <span>
                    <strong className="text-rose-900">Submission Error: </strong>
                    {apiError}
                  </span>
                ) : (
                  <span>
                    <strong className="text-rose-900">Please fix highlighted fields: </strong>
                    {Object.values(errors).slice(0, 3).join(" • ")}
                    {Object.keys(errors).length > 3 ? ` (+${Object.keys(errors).length - 3} more)` : ""}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* BOTTOM DISPATCH SUMMARY & SUBMIT BAR */}
          {/* ============================================================== */}
          <div className="px-4 py-2.5 bg-surface-subtle border-t border-border-default flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#030164]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>India → {receiverCountry}</span>
                <span className="text-slate-300">•</span>
                <span className="text-text-secondary font-medium">{serviceType}</span>
                {weightKg && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span className="font-mono text-text-primary">{weightKg} kg</span>
                  </>
                )}
              </div>

              <div
                className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[11px] font-mono font-bold text-[#030164]"
                title={
                  currency === "USD"
                    ? `Approx ₹${totalDeclaredInrEquivalent.toLocaleString()} INR @ ${exchangeRate}`
                    : undefined
                }
              >
                Total Value:{" "}
                {currency === "USD"
                  ? `$${totalDeclaredValue.toFixed(2)} USD`
                  : `₹${totalDeclaredValue.toLocaleString()} INR`}
              </div>

              <span
                className="text-[10px] text-text-secondary hidden xl:inline-flex items-center gap-1"
                title="Final freight charges and customs export clearances will be verified upon package intake. Destination import tariffs (if applicable) are assessed by destination country customs."
              >
                <Info className="w-3 h-3 text-[#2563EB]" />
                <span>Freight &amp; customs verified at intake • By submitting, you agree to </span>
                <Link href="/terms" target="_blank" className="text-[#2563EB] hover:underline font-semibold">
                  Carriage Terms
                </Link>
              </span>
            </div>

            <Button
              type="submit"
              variant="accent"
              size="md"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-5 h-9 bg-gradient-to-r from-[#030164] to-[#2563EB] hover:from-[#02004a] hover:to-[#1d4ed8] text-white font-bold text-xs rounded-xl shadow-md shadow-[#030164]/20 hover:shadow-lg transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing Consignment...</span>
                </>
              ) : (
                <>
                  <Plane className="w-3.5 h-3.5" />
                  <span>
                    {isAdminMode
                      ? "Confirm & Dispatch International Shipment"
                      : "Confirm & Submit International Booking"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
