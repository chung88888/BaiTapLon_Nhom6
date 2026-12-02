package service;

import java.util.HashMap;

import model.Seat;
import model.Stadium;
import model.Stand;
import model.Ticket;

public class StatisticsManager {
    private final Stadium stadium;
    private final TicketManager ticketManager;

    public StatisticsManager(Stadium stadium, TicketManager ticketManager) {
        this.stadium = stadium;
        this.ticketManager = ticketManager;
    }

    public int countSoldTickets() {
        return ticketManager.getTicketsByStatus("DA BAN").size();
    }

    public int countReturnedTickets() {
        return ticketManager.getTicketsByStatus("DA TRA").size();
    }

    public int countTotalSeats() {
        int total = 0;
        for (Stand stand : stadium.getStands()) {
            total += stand.getSeatCount();
        }
        return total;
    }

    public int countAvailableSeats() {
        int available = 0;
        for (Stand stand : stadium.getStands()) {
            for (Seat seat : stand.getSeats()) {
                if (!seat.isSold()) {
                    available++;
                }
            }
        }
        return available;
    }

    public HashMap<String, Long> revenueByStand() {
        HashMap<String, Long> revenue = new HashMap<String, Long>();
        for (Stand stand : stadium.getStands()) {
            revenue.put(stand.getCode(), 0L);
        }
        for (Ticket ticket : ticketManager.getAllTickets()) {
            if (ticket.isSold()) {
                Long current = revenue.get(ticket.getStandCode());
                if (current == null) {
                    current = 0L;
                }
                revenue.put(ticket.getStandCode(), current + ticket.getPrice());
            }
        }
        return revenue;
    }

    public long totalRevenue() {
        long total = 0;
        for (Ticket ticket : ticketManager.getAllTickets()) {
            if (ticket.isSold()) {
                total += ticket.getPrice();
            }
        }
        return total;
    }
}
