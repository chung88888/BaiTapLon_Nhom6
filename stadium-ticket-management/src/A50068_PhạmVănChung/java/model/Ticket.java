package model;

public class Ticket {
    private final String code;
    private final String standCode;
    private final String seatCode;
    private final Customer customer;
    private final long price;
    private String status;

    public Ticket(String code, String standCode, String seatCode, Customer customer, long price) {
        this.code = code;
        this.standCode = standCode;
        this.seatCode = seatCode;
        this.customer = customer;
        this.price = price;
        this.status = "DA BAN";
    }

    public String getCode() {
        return code;
    }

    public String getStandCode() {
        return standCode;
    }

    public String getSeatCode() {
        return seatCode;
    }

    public Customer getCustomer() {
        return customer;
    }

    public long getPrice() {
        return price;
    }

    public String getStatus() {
        return status;
    }

    public boolean isSold() {
        return "DA BAN".equals(status);
    }

    public void markReturned() {
        status = "DA TRA";
    }
}
