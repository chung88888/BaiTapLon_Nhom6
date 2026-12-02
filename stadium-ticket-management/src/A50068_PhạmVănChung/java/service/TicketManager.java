package service;

import java.util.ArrayList;
import java.util.Hashtable;
import java.util.Locale;

import model.Customer;
import model.Seat;
import model.Stadium;
import model.Stand;
import model.Ticket;

public class TicketManager {
    private final Stadium stadium;
    private final ArrayList<Ticket> tickets = new ArrayList<Ticket>();
    private final Hashtable<String, Ticket> ticketsByCode = new Hashtable<String, Ticket>();
    private int nextTicketNumber = 1;

    public TicketManager(Stadium stadium) {
        this.stadium = stadium;
    }

    public Ticket sellTicket(String standCode, String seatCode, String customerName, String phoneNumber) {
        Stand stand = requireStand(standCode);
        Seat seat = requireSeat(stand, seatCode);
        if (seat.isSold()) {
            throw new IllegalArgumentException("Ghe nay da duoc ban.");
        }

        Customer customer = new Customer(customerName, phoneNumber);
        Ticket ticket = new Ticket(generateTicketCode(), stand.getCode(), seat.getCode(), customer, stand.getTicketPrice());
        seat.markSold();
        tickets.add(ticket);
        ticketsByCode.put(ticket.getCode(), ticket);
        return ticket;
    }

    public Ticket returnTicket(String ticketCode) {
        Ticket ticket = findByCode(ticketCode);
        if (ticket == null) {
            throw new IllegalArgumentException("Khong tim thay ve.");
        }
        if (!ticket.isSold()) {
            throw new IllegalArgumentException("Ve nay da duoc tra truoc do.");
        }

        Stand stand = stadium.findStand(ticket.getStandCode());
        if (stand == null) {
            throw new IllegalArgumentException("Khong tim thay khan dai cua ve.");
        }
        Seat seat = stand.findSeat(ticket.getSeatCode());
        if (seat == null) {
            throw new IllegalArgumentException("Khong tim thay ghe cua ve.");
        }
        ticket.markReturned();
        seat.markAvailable();
        return ticket;
    }

    public Ticket findByCode(String ticketCode) {
        if (ticketCode == null) {
            return null;
        }
        return ticketsByCode.get(ticketCode.trim().toUpperCase());
    }

    public ArrayList<Ticket> search(String keyword) {
        ArrayList<Ticket> result = new ArrayList<Ticket>();
        if (keyword == null || keyword.trim().isEmpty()) {
            return result;
        }
        String query = keyword.trim().toLowerCase(Locale.ROOT);
        for (Ticket ticket : tickets) {
            if (ticket.getCode().toLowerCase(Locale.ROOT).contains(query)
                    || ticket.getCustomer().getName().toLowerCase(Locale.ROOT).contains(query)
                    || ticket.getCustomer().getPhoneNumber().contains(query)
                    || ticket.getSeatCode().toLowerCase(Locale.ROOT).contains(query)) {
                result.add(ticket);
            }
        }
        return result;
    }

    public boolean hasSoldTicketForStand(String standCode) {
        for (Ticket ticket : tickets) {
            if (ticket.isSold() && ticket.getStandCode().equalsIgnoreCase(standCode)) {
                return true;
            }
        }
        return false;
    }

    public ArrayList<Ticket> getAllTickets() {
        return new ArrayList<Ticket>(tickets);
    }

    public ArrayList<Ticket> getTicketsByStatus(String status) {
        ArrayList<Ticket> result = new ArrayList<Ticket>();
        for (Ticket ticket : tickets) {
            if (ticket.getStatus().equals(status)) {
                result.add(ticket);
            }
        }
        return result;
    }

    private String generateTicketCode() {
        String ticketCode;
        do {
            ticketCode = String.format("V%03d", nextTicketNumber++);
        } while (ticketsByCode.containsKey(ticketCode));
        return ticketCode;
    }

    private Stand requireStand(String standCode) {
        Stand stand = stadium.findStand(standCode);
        if (stand == null) {
            throw new IllegalArgumentException("Khong tim thay khan dai.");
        }
        return stand;
    }

    private Seat requireSeat(Stand stand, String seatCode) {
        Seat seat = stand.findSeat(seatCode);
        if (seat == null) {
            throw new IllegalArgumentException("Khong tim thay ghe.");
        }
        return seat;
    }
}
