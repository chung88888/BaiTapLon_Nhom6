package model;

public class Seat {
    private final String code;
    private boolean sold;

    public Seat(String code) {
        this.code = code;
        this.sold = false;
    }

    public String getCode() {
        return code;
    }

    public boolean isSold() {
        return sold;
    }

    public void markSold() {
        sold = true;
    }

    public void markAvailable() {
        sold = false;
    }

    public String getStatus() {
        return sold ? "DA BAN" : "TRONG";
    }
}
