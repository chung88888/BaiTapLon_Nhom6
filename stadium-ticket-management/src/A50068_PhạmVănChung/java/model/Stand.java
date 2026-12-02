package model;

import java.util.ArrayList;
import java.util.HashSet;

public class Stand {
    private final String code;
    private String name;
    private final int seatCount;
    private long ticketPrice;
    private final ArrayList<Seat> seats;
    private final HashSet<String> seatCodes;

    public Stand(String code, String name, int seatCount, long ticketPrice) {
        validate(code, name, seatCount, ticketPrice);
        this.code = code.trim().toUpperCase();
        this.name = name.trim();
        this.seatCount = seatCount;
        this.ticketPrice = ticketPrice;
        this.seats = new ArrayList<Seat>();
        this.seatCodes = new HashSet<String>();
        createSeats();
    }

    private void validate(String standCode, String standName, int numberOfSeats, long price) {
        if (standCode == null || standCode.trim().isEmpty()) {
            throw new IllegalArgumentException("Ma khan dai khong duoc de trong.");
        }
        if (standName == null || standName.trim().isEmpty()) {
            throw new IllegalArgumentException("Ten khan dai khong duoc de trong.");
        }
        if (numberOfSeats <= 0) {
            throw new IllegalArgumentException("So luong ghe phai lon hon 0.");
        }
        if (price <= 0) {
            throw new IllegalArgumentException("Gia ve phai lon hon 0.");
        }
    }

    private void createSeats() {
        for (int index = 1; index <= seatCount; index++) {
            String seatCode = code + "-G" + String.format("%02d", index);
            seatCodes.add(seatCode);
            seats.add(new Seat(seatCode));
        }
    }

    public Seat findSeat(String seatCode) {
        if (seatCode == null || !seatCodes.contains(seatCode.trim().toUpperCase())) {
            return null;
        }
        for (Seat seat : seats) {
            if (seat.getCode().equalsIgnoreCase(seatCode.trim())) {
                return seat;
            }
        }
        return null;
    }

    public ArrayList<Seat> getAvailableSeats() {
        ArrayList<Seat> availableSeats = new ArrayList<Seat>();
        for (Seat seat : seats) {
            if (!seat.isSold()) {
                availableSeats.add(seat);
            }
        }
        return availableSeats;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Ten khan dai khong duoc de trong.");
        }
        this.name = name.trim();
    }

    public int getSeatCount() {
        return seatCount;
    }

    public long getTicketPrice() {
        return ticketPrice;
    }

    public void setTicketPrice(long ticketPrice) {
        if (ticketPrice <= 0) {
            throw new IllegalArgumentException("Gia ve phai lon hon 0.");
        }
        this.ticketPrice = ticketPrice;
    }

    public ArrayList<Seat> getSeats() {
        return new ArrayList<Seat>(seats);
    }
}
