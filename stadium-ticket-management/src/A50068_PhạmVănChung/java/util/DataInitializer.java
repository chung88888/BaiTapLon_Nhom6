package util;

import service.StandManager;
import service.TicketManager;

public final class DataInitializer {
    private DataInitializer() {
    }

    public static void loadSampleData(StandManager standManager, TicketManager ticketManager) {
        standManager.addStand("K01", "Khan dai A", 20, 150000);
        standManager.addStand("K02", "Khan dai B", 30, 200000);
        standManager.addStand("K03", "Khan dai C", 15, 100000);

        ticketManager.sellTicket("K01", "K01-G01", "Nguyen Van An", "0912345678");
        ticketManager.sellTicket("K01", "K01-G02", "Tran Van Binh", "0987654321");
        String returnedTicketCode = ticketManager.sellTicket("K02", "K02-G01", "Le Van Cuong", "0901122334").getCode();
        ticketManager.returnTicket(returnedTicketCode);
    }
}
