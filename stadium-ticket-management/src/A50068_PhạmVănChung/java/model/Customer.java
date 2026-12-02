package model;

public class Customer {
    private final String name;
    private final String phoneNumber;

    public Customer(String name, String phoneNumber) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Ten khach hang khong duoc de trong.");
        }
        if (phoneNumber == null || phoneNumber.trim().isEmpty()) {
            throw new IllegalArgumentException("So dien thoai khong duoc de trong.");
        }
        this.name = name.trim();
        this.phoneNumber = phoneNumber.trim();
    }

    public String getName() {
        return name;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }
}
