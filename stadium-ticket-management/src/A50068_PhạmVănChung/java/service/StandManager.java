package service;

import java.util.ArrayList;
import java.util.Locale;

import model.Stadium;
import model.Stand;

public class StandManager {
    private final Stadium stadium;
    private TicketManager ticketManager;

    public StandManager() {
        stadium = new Stadium();
    }

    public void setTicketManager(TicketManager ticketManager) {
        this.ticketManager = ticketManager;
    }

    public Stand addStand(String code, String name, int seatCount, long ticketPrice) {
        Stand stand = new Stand(code, name, seatCount, ticketPrice);
        stadium.addStand(stand);
        return stand;
    }

    public void updateStand(String code, String name, long ticketPrice) {
        Stand stand = requireStand(code);
        stand.setName(name);
        stand.setTicketPrice(ticketPrice);
    }

    public void deleteStand(String code) {
        Stand stand = requireStand(code);
        if (ticketManager != null && ticketManager.hasSoldTicketForStand(stand.getCode())) {
            throw new IllegalArgumentException("Khong the xoa khan dai dang co ve da ban.");
        }
        stadium.removeStand(stand.getCode());
    }

    public Stand findByCode(String code) {
        return stadium.findStand(code);
    }

    public ArrayList<Stand> getAllStands() {
        return stadium.getStands();
    }

    public ArrayList<Stand> search(String keyword) {
        ArrayList<Stand> result = new ArrayList<Stand>();
        if (keyword == null || keyword.trim().isEmpty()) {
            return result;
        }
        String query = keyword.trim().toLowerCase(Locale.ROOT);
        for (Stand stand : stadium.getStands()) {
            if (stand.getCode().toLowerCase(Locale.ROOT).contains(query)
                    || stand.getName().toLowerCase(Locale.ROOT).contains(query)) {
                result.add(stand);
            }
        }
        return result;
    }

    public Stadium getStadium() {
        return stadium;
    }

    private Stand requireStand(String code) {
        Stand stand = stadium.findStand(code);
        if (stand == null) {
            throw new IllegalArgumentException("Khong tim thay khan dai.");
        }
        return stand;
    }
}
