import React, { createContext, useContext, useState } from "react";

export interface Ticket {
  ticketId: string;
  busId: string;
  routeId: string;
  routeName: string;
  source: string;
  destination: string;
  travelDate: string;
  numSeats: number;
  totalPrice: number;
  bookedAt: string;
  status: "Confirmed" | "Cancelled" | "Completed" | "Verified";
  qrCode?: string; // Base64 QR code image from backend
  bookingId?: string; // Backend booking ID
}

interface TicketsContextType {
  tickets: Ticket[];
  addTicket: (ticket: Omit<Ticket, "ticketId" | "bookedAt" | "status">) => Ticket;
  getTickets: () => Ticket[];
  cancelTicket: (ticketId: string) => void;
  updateTicketStatus: (ticketId: string, status: Ticket["status"]) => void;
}

const TicketsContext = createContext<TicketsContextType | undefined>(undefined);

export function TicketsProvider({ children }: { children: React.ReactNode }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);

  const generateTicketId = () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `TKT-${timestamp}-${random}`;
  };

  const addTicket = (ticketData: Omit<Ticket, "ticketId" | "bookedAt" | "status">): Ticket => {
    const newTicket: Ticket = {
      ...ticketData,
      ticketId: ticketData.bookingId || generateTicketId(),
      bookedAt: new Date().toISOString(),
      status: "Confirmed",
    };
    
    setTickets((prev) => [newTicket, ...prev]);
    return newTicket;
  };

  const getTickets = () => tickets;

  const cancelTicket = (ticketId: string) => {
    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.ticketId === ticketId
          ? { ...ticket, status: "Cancelled" as const }
          : ticket
      )
    );
  };

  const updateTicketStatus = (ticketId: string, status: Ticket["status"]) => {
    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.ticketId === ticketId
          ? { ...ticket, status }
          : ticket
      )
    );
  };

  return (
    <TicketsContext.Provider value={{ tickets, addTicket, getTickets, cancelTicket, updateTicketStatus }}>
      {children}
    </TicketsContext.Provider>
  );
}

export function useTickets() {
  const context = useContext(TicketsContext);
  if (context === undefined) {
    throw new Error("useTickets must be used within a TicketsProvider");
  }
  return context;
}
