package util;

import java.util.Scanner;

public class InputHelper {
    private final Scanner scanner;

    public InputHelper(Scanner scanner) {
        this.scanner = scanner;
    }

    public String readRequiredString(String prompt) {
        while (true) {
            System.out.print(prompt);
            String value = scanner.nextLine().trim();
            if (!value.isEmpty()) {
                return value;
            }
            System.out.println("Du lieu khong duoc de trong. Vui long nhap lai.");
        }
    }

    public int readPositiveInt(String prompt) {
        while (true) {
            try {
                System.out.print(prompt);
                int value = Integer.parseInt(scanner.nextLine().trim());
                if (value > 0) {
                    return value;
                }
            } catch (NumberFormatException ignored) {
                // The message below handles both non-number and non-positive input.
            }
            System.out.println("Vui long nhap mot so nguyen duong.");
        }
    }

    public long readPositiveLong(String prompt) {
        while (true) {
            try {
                System.out.print(prompt);
                long value = Long.parseLong(scanner.nextLine().trim());
                if (value > 0) {
                    return value;
                }
            } catch (NumberFormatException ignored) {
                // The message below handles both non-number and non-positive input.
            }
            System.out.println("Vui long nhap mot so duong.");
        }
    }

    public int readMenuChoice(String[] menuItems, int min, int max) {
        for (String item : menuItems) {
            System.out.println(item);
        }
        while (true) {
            try {
                System.out.print("Nhap lua chon: ");
                int choice = Integer.parseInt(scanner.nextLine().trim());
                if (choice >= min && choice <= max) {
                    return choice;
                }
            } catch (NumberFormatException ignored) {
                // Keep the console loop alive when a non-number is entered.
            }
            System.out.println("Lua chon khong hop le. Vui long nhap lai.");
        }
    }
}
