/*export type Tour = {
  id: number
  name: string
  description: string
  destination: string
  durationDays: number
  pricePerPerson: number
  imageUrl: string
}*/
export type BookingResponse = {
  id: number
  status: string
  customerName: string
  customerEmail: string
  startDate: string
  guests: number
}

export type Departure = {id:number;startDate:string;capacity:number;availableGuests:number}
export type AddOn = {
  id: number;
  name: string;
  description: string;
  preference: string;
  price: number;
  available: boolean;
}
export type BookingAddOn = {
  addonId: number;
  name: string;
  description: string;
  preference: string;
  price: number;
}
export type Tour = {id:number;name:string;description:string;destination:string;durationDays:number;pricePerPerson:number|null;onDemand:boolean;imageUrl:string;departures:Departure[];addons:AddOn[];active?:boolean}
export type User = {email:string;fullName:string;role:'CUSTOMER'|'ADMIN'}
export type BookingStatus = "PENDING" | "CONFIRMED" | "DECLINED" | "CANCELLED"
export type Booking = {id:number;tourName:string;destination:string;startDate:string;guests:number;totalAmount:number;currency:string;status:BookingStatus;paymentStatus:string;addons:BookingAddOn[]}
export type AdminBooking = Booking & {customerName:string;customerEmail:string}

export type SafariCar = {
  id:number; name:string; description:string; destination:string; passengerCapacity:number; active?:boolean;
  dailyRateUsd:number; guideDailyRateUsd:number; imageUrl:string
}
export type CarBooking = {
  id:number; carName:string; destination:string; startDate:string; endDate:string;
  pickupLocation:string; dropoffLocation:string; passengers:number; driverIncluded:boolean;
  guideIncluded:boolean; totalAmount:number; currency:string; status:BookingStatus; paymentStatus:string;
  customerName:string; customerEmail:string
}
export type CarBookingRequest = {
  carId:number; startDate:string; endDate:string; pickupLocation:string; dropoffLocation:string;
  passengers:number; guideIncluded:boolean; customerName:string; customerEmail:string
}

export type TravelPlannerRequest = {
  query: string;
  destination?: string;
  startDate?: string;
  durationDays?: number;
  groupSize?: number;
  budgetPerPersonUsd?: number;
}

export type TravelRecommendation = {
  id: number;
  name: string;
  description: string;
  destination: string;
  durationDays: number;
  pricePerPerson: number | null;
  onDemand: boolean;
  imageUrl: string;
  nextDeparture: string | null;
  availableGuests: number;
  explanation: string;
}

export type TravelPlannerResponse = {
  summary: string;
  travelTip: string | null;
  interpretedDestination: string | null;
  interpretedBudgetPerPersonUsd: number | null;
  interpretedDurationDays: number | null;
  interpretedGroupSize: number | null;
  recommendations: TravelRecommendation[];
}

export type CompanionListingInput = {
  destination: string;
  startDate: string;
  durationDays: number;
  groupSize: number;
  budgetPerPersonUsd?: number;
}

export type CompanionListing = CompanionListingInput & { id: number }
export type CompanionMatch = CompanionListing
export type CompanionConnection = CompanionListing & {
  status: "REQUESTED" | "ACCEPTED" | "DECLINED";
  incoming: boolean;
  contactEmail: string | null;
}
export type CompanionOverview = {
  listing: CompanionListing | null;
  matches: CompanionMatch[];
  connections: CompanionConnection[];
}
