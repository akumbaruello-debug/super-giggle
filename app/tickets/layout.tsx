'use client';

import React, { useEffect, useState } from "react";
import { Table } from "../../components/ui/Table";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Sidebar } from "../../components/layout/Sidebar";
import { getTickets, createTicket, type Ticket } from "../../lib/services/ticketService";
import { auth } from "../../lib/auth";

const TicketLayout = () => {
  const [user, setUser] = useState<any>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    const initUser = async () => {
      const session = await auth();
      setUser(session?.user || null);
    };
    initUser();
  }, []);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        if (user) {
          const ticketData = await getTickets();
          setTickets(ticketData.filter(ticket => ticket.creator_id === user.id));
        }
      } catch (error) {
        console.error("Failed to fetch tickets:", error);
      }
    };
    fetchTickets();
  }, [user]);

  const handleCreateTicket = async () => {
    try {
      if (user) {
        const newTicket = await createTicket({
          title: "New Ticket",
          description: "Description of the ticket.",
          division_id: user.division_id || "",
          category: "GENERAL" as const,
          priority: "MEDIUM" as const,
        });
        if (newTicket) {
          setTickets((prev) => [...prev, newTicket]);
        }
      }
    } catch (error) {
      console.error("Failed to create ticket:", error);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row">
      <Sidebar
        items={[{ label: "Home", href: "/" }, { label: "Tickets", href: "/tickets" }]}
      />

      <main className="flex-1 p-4">
        <Card title="Ticket Summary">
          <p>Placeholder for ticket overview/summary data.</p>
        </Card>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-4 text-left font-medium">ID</th>
                <th className="p-4 text-left font-medium">Title</th>
                <th className="p-4 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id} className="border-b">
                  <td className="p-4">{ticket.id.slice(0, 8)}</td>
                  <td className="p-4">{ticket.title}</td>
                  <td className="p-4">{ticket.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4">
          <Button className="primary" onClick={handleCreateTicket}>
            Create New Ticket
          </Button>
        </div>
      </main>
    </div>
  );
};

export default TicketLayout;
