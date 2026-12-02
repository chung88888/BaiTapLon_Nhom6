import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.Scanner;

import model.Seat;
import model.Stand;
import model.Ticket;
import service.StandManager;
import service.StatisticsManager;
import service.TicketManager;
import util.DataInitializer;
import util.InputHelper;

public class Main {
    private static final String[] MAIN_MENU = {
            "==================================================",
            "HE THONG QUAN LY VA BAN VE SAN VAN DONG",
            "1. Quan ly khan dai",
            "2. Quan ly ve",
            "3. Tra cuu va thong ke",
            "4. Hien thi du lieu mau",
            "5. Thoat"
    };
    private static final String[] STAND_MENU = {
            "========== QUAN LY KHAN DAI ==========" ,
            "1. Them khan dai",
            "2. Sua thong tin khan dai",
            "3. Xoa khan dai",
            "4. Hien thi danh sach khan dai",
            "5. Tim kiem khan dai",
            "6. Quay lai"
    };
    private static final String[] TICKET_MENU = {
            "========== QUAN LY VE ==========" ,
            "1. Hien thi tat ca ghe",
            "2. Hien thi ghe con trong",
            "3. Ban ve",
            "4. Tra ve",
            "5. Quay lai"
    };
    private static final String[] STATISTICS_MENU = {
            "========== TRA CUU VA THONG KE ==========" ,
            "1. Tim kiem ve",
            "2. Danh sach ve da ban",
            "3. Danh sach ve da tra",
            "4. Thong ke so ve",
            "5. Thong ke so ghe con trong",
            "6. Doanh thu tung khan dai",
            "7. Tong doanh thu",
            "8. Quay lai"
    };

    private final InputHelper input;
    private final StandManager standManager;
    private final TicketManager ticketManager;
    private final StatisticsManager statisticsManager;

    private Main() {
        input = new InputHelper(new Scanner(System.in));
        standManager = new StandManager();
        ticketManager = new TicketManager(standManager.getStadium());
        standManager.setTicketManager(ticketManager);
        statisticsManager = new StatisticsManager(standManager.getStadium(), ticketManager);
        DataInitializer.loadSampleData(standManager, ticketManager);
    }

    public static void main(String[] args) {
        new Main().run();
    }

    private void run() {
        boolean running = true;
        while (running) {
            int choice = input.readMenuChoice(MAIN_MENU, 1, 5);
            if (choice == 1) {
                manageStands();
            } else if (choice == 2) {
                manageTickets();
            } else if (choice == 3) {
                showStatisticsMenu();
            } else if (choice == 4) {
                showSampleData();
            } else {
                running = false;
                System.out.println("Cam on ban da su dung chuong trinh.");
            }
        }
    }

    private void manageStands() {
        boolean active = true;
        while (active) {
            int choice = input.readMenuChoice(STAND_MENU, 1, 6);
            try {
                if (choice == 1) {
                    addStand();
                } else if (choice == 2) {
                    updateStand();
                } else if (choice == 3) {
                    deleteStand();
                } else if (choice == 4) {
                    printStands(standManager.getAllStands());
                } else if (choice == 5) {
                    searchStands();
                } else {
                    active = false;
                }
            } catch (IllegalArgumentException exception) {
                System.out.println("Loi: " + exception.getMessage());
            }
        }
    }

    private void manageTickets() {
        boolean active = true;
        while (active) {
            int choice = input.readMenuChoice(TICKET_MENU, 1, 5);
            try {
                if (choice == 1) {
                    showSeats(false);
                } else if (choice == 2) {
                    showSeats(true);
                } else if (choice == 3) {
                    sellTicket();
                } else if (choice == 4) {
                    returnTicket();
                } else {
                    active = false;
                }
            } catch (IllegalArgumentException exception) {
                System.out.println("Loi: " + exception.getMessage());
            }
        }
    }

    private void showStatisticsMenu() {
        boolean active = true;
        while (active) {
            int choice = input.readMenuChoice(STATISTICS_MENU, 1, 8);
            if (choice == 1) {
                searchTickets();
            } else if (choice == 2) {
                printTickets(ticketManager.getTicketsByStatus("DA BAN"));
            } else if (choice == 3) {
                printTickets(ticketManager.getTicketsByStatus("DA TRA"));
            } else if (choice == 4) {
                printTicketSummary();
            } else if (choice == 5) {
                System.out.println("So ghe con trong: " + statisticsManager.countAvailableSeats());
            } else if (choice == 6) {
                printRevenueByStand();
            } else if (choice == 7) {
                System.out.println("Tong doanh thu: " + money(statisticsManager.totalRevenue()));
            } else {
                active = false;
            }
        }
    }

    private void addStand() {
        String code = input.readRequiredString("Ma khan dai: ");
        String name = input.readRequiredString("Ten khan dai: ");
        int seatCount = input.readPositiveInt("So luong ghe: ");
        long price = input.readPositiveLong("Gia ve: ");
        standManager.addStand(code, name, seatCount, price);
        System.out.println("Them khan dai thanh cong.");
    }

    private void updateStand() {
        String code = input.readRequiredString("Ma khan dai can sua: ");
        Stand stand = standManager.findByCode(code);
        if (stand == null) {
            throw new IllegalArgumentException("Khong tim thay khan dai.");
        }
        System.out.println("So luong ghe duoc giu nguyen: " + stand.getSeatCount());
        String newName = input.readRequiredString("Ten moi: ");
        long newPrice = input.readPositiveLong("Gia ve moi: ");
        standManager.updateStand(code, newName, newPrice);
        System.out.println("Cap nhat khan dai thanh cong.");
    }

    private void deleteStand() {
        String code = input.readRequiredString("Ma khan dai can xoa: ");
        standManager.deleteStand(code);
        System.out.println("Xoa khan dai thanh cong.");
    }

    private void searchStands() {
        String keyword = input.readRequiredString("Nhap ma hoac ten khan dai: ");
        printStands(standManager.search(keyword));
    }

    private void showSeats(boolean onlyAvailable) {
        String code = input.readRequiredString("Ma khan dai: ");
        Stand stand = standManager.findByCode(code);
        if (stand == null) {
            throw new IllegalArgumentException("Khong tim thay khan dai.");
        }
        System.out.println(stand.getCode() + " - " + stand.getName());
        ArrayList<Seat> seats = onlyAvailable ? stand.getAvailableSeats() : stand.getSeats();
        if (seats.isEmpty()) {
            System.out.println("Khong co ghe phu hop.");
            return;
        }
        for (Seat seat : seats) {
            System.out.println(seat.getCode() + " [" + seat.getStatus() + "]");
        }
    }

    private void sellTicket() {
        String standCode = input.readRequiredString("Ma khan dai: ");
        Stand stand = standManager.findByCode(standCode);
        if (stand == null) {
            throw new IllegalArgumentException("Khong tim thay khan dai.");
        }
        System.out.println("Danh sach ghe con trong:");
        for (Seat seat : stand.getAvailableSeats()) {
            System.out.println(seat.getCode());
        }
        String seatCode = input.readRequiredString("Chon ghe: ");
        String customerName = input.readRequiredString("Ten khach hang: ");
        String phoneNumber = input.readRequiredString("So dien thoai: ");
        Ticket ticket = ticketManager.sellTicket(standCode, seatCode, customerName, phoneNumber);
        System.out.println("Ve duoc ban thanh cong!");
        printTicket(ticket);
    }

    private void returnTicket() {
        String ticketCode = input.readRequiredString("Ma ve can tra: ");
        Ticket ticket = ticketManager.returnTicket(ticketCode);
        System.out.println("Tra ve thanh cong. Ghe " + ticket.getSeatCode() + " da ve trang thai TRONG.");
    }

    private void searchTickets() {
        String keyword = input.readRequiredString("Nhap ma ve, ten, so dien thoai hoac ma ghe: ");
        printTickets(ticketManager.search(keyword));
    }

    private void showSampleData() {
        System.out.println("========== KHAN DAI MAU ==========");
        printStands(standManager.getAllStands());
        System.out.println("========== VE MAU ==========");
        printTickets(ticketManager.getAllTickets());
    }

    private void printStands(ArrayList<Stand> stands) {
        if (stands.isEmpty()) {
            System.out.println("Khong co khan dai phu hop.");
            return;
        }
        System.out.printf("%-10s %-22s %-10s %-15s%n", "MA", "TEN", "SO GHE", "GIA VE");
        System.out.println("--------------------------------------------------------------");
        for (Stand stand : stands) {
            System.out.printf("%-10s %-22s %-10d %-15s%n", stand.getCode(), stand.getName(), stand.getSeatCount(), money(stand.getTicketPrice()));
        }
    }

    private void printTickets(ArrayList<Ticket> tickets) {
        if (tickets.isEmpty()) {
            System.out.println("Khong co ve phu hop.");
            return;
        }
        System.out.printf("%-8s %-8s %-10s %-20s %-15s %-12s%n", "MA VE", "KHAN DAI", "GHE", "KHACH HANG", "GIA", "TRANG THAI");
        System.out.println("-------------------------------------------------------------------------------------");
        for (Ticket ticket : tickets) {
            System.out.printf("%-8s %-8s %-10s %-20s %-15s %-12s%n", ticket.getCode(), ticket.getStandCode(), ticket.getSeatCode(), ticket.getCustomer().getName(), money(ticket.getPrice()), ticket.getStatus());
        }
    }

    private void printTicket(Ticket ticket) {
        System.out.println("Ma ve: " + ticket.getCode());
        System.out.println("Khan dai: " + ticket.getStandCode());
        System.out.println("Ghe: " + ticket.getSeatCode());
        System.out.println("Khach hang: " + ticket.getCustomer().getName());
        System.out.println("Gia ve: " + money(ticket.getPrice()));
        System.out.println("Trang thai: " + ticket.getStatus());
    }

    private void printTicketSummary() {
        System.out.println("Tong so ve da ban: " + statisticsManager.countSoldTickets());
        System.out.println("Tong so ve da tra: " + statisticsManager.countReturnedTickets());
        System.out.println("Tong so ghe: " + statisticsManager.countTotalSeats());
        System.out.println("So ghe con trong: " + statisticsManager.countAvailableSeats());
    }

    private void printRevenueByStand() {
        HashMap<String, Long> revenue = statisticsManager.revenueByStand();
        for (Map.Entry<String, Long> entry : revenue.entrySet()) {
            System.out.println("Khan dai " + entry.getKey() + ": " + money(entry.getValue()));
        }
    }

    private String money(long value) {
        return String.format("%,d VND", value);
    }
}
