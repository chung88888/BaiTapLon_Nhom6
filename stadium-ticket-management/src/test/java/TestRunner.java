import model.Stand;
import model.Ticket;
import service.StandManager;
import service.StatisticsManager;
import service.TicketManager;

/**
 * Lightweight tests that run with only the JDK (no external library needed).
 */
public class TestRunner {
    private int passed;
    private int failed;

    public static void main(String[] args) {
        new TestRunner().run();
    }

    private void run() {
        testAddStandSuccessfully();
        testRejectDuplicateStandCode();
        testRejectNegativeSeatCount();
        testRejectNegativePrice();
        testSellTicketSuccessfully();
        testRejectSellingAnOccupiedSeat();
        testRejectSellingUnknownSeat();
        testReturnTicketSuccessfully();
        testRejectReturningUnknownTicket();
        testRejectReturningTicketTwice();
        testDeleteStandWithoutSoldTickets();
        testRejectDeletingStandWithSoldTickets();
        testFindStand();
        testFindTicket();
        testCountAvailableSeats();
        testCalculateRevenue();

        System.out.println("Passed: " + passed + ", Failed: " + failed);
        if (failed > 0) {
            throw new AssertionError("There are failing tests.");
        }
    }

    private void testAddStandSuccessfully() {
        Context context = new Context();
        Stand stand = context.standManager.addStand("K10", "Khan dai 10", 3, 100000);
        assertEquals("K10", stand.getCode(), "adds a stand");
    }

    private void testRejectDuplicateStandCode() {
        Context context = new Context();
        context.standManager.addStand("K10", "Khan dai 10", 3, 100000);
        assertThrows(new Runnable() {
            @Override
            public void run() {
                context.standManager.addStand("K10", "Khac", 3, 100000);
            }
        }, "rejects duplicate stand code");
    }

    private void testRejectNegativeSeatCount() {
        final Context context = new Context();
        assertThrows(new Runnable() {
            @Override
            public void run() {
                context.standManager.addStand("K10", "Khan dai 10", -1, 100000);
            }
        }, "rejects negative seat count");
    }

    private void testRejectNegativePrice() {
        final Context context = new Context();
        assertThrows(new Runnable() {
            @Override
            public void run() {
                context.standManager.addStand("K10", "Khan dai 10", 3, -1);
            }
        }, "rejects negative ticket price");
    }

    private void testSellTicketSuccessfully() {
        Context context = contextWithStand();
        Ticket ticket = context.ticketManager.sellTicket("K01", "K01-G01", "An", "0900000001");
        assertEquals("DA BAN", ticket.getStatus(), "sells available seat");
    }

    private void testRejectSellingAnOccupiedSeat() {
        final Context context = contextWithStand();
        context.ticketManager.sellTicket("K01", "K01-G01", "An", "0900000001");
        assertThrows(new Runnable() {
            @Override
            public void run() {
                context.ticketManager.sellTicket("K01", "K01-G01", "Binh", "0900000002");
            }
        }, "rejects selling an occupied seat");
    }

    private void testRejectSellingUnknownSeat() {
        final Context context = contextWithStand();
        assertThrows(new Runnable() {
            @Override
            public void run() {
                context.ticketManager.sellTicket("K01", "K01-G99", "An", "0900000001");
            }
        }, "rejects an unknown seat");
    }

    private void testReturnTicketSuccessfully() {
        Context context = contextWithStand();
        Ticket ticket = context.ticketManager.sellTicket("K01", "K01-G01", "An", "0900000001");
        context.ticketManager.returnTicket(ticket.getCode());
        assertEquals("DA TRA", ticket.getStatus(), "returns a sold ticket");
    }

    private void testRejectReturningUnknownTicket() {
        final Context context = contextWithStand();
        assertThrows(new Runnable() {
            @Override
            public void run() {
                context.ticketManager.returnTicket("V999");
            }
        }, "rejects an unknown ticket");
    }

    private void testRejectReturningTicketTwice() {
        final Context context = contextWithStand();
        Ticket ticket = context.ticketManager.sellTicket("K01", "K01-G01", "An", "0900000001");
        context.ticketManager.returnTicket(ticket.getCode());
        assertThrows(new Runnable() {
            @Override
            public void run() {
                context.ticketManager.returnTicket(ticket.getCode());
            }
        }, "rejects returning a ticket twice");
    }

    private void testDeleteStandWithoutSoldTickets() {
        Context context = contextWithStand();
        context.standManager.deleteStand("K01");
        assertEquals(null, context.standManager.findByCode("K01"), "deletes unused stand");
    }

    private void testRejectDeletingStandWithSoldTickets() {
        final Context context = contextWithStand();
        context.ticketManager.sellTicket("K01", "K01-G01", "An", "0900000001");
        assertThrows(new Runnable() {
            @Override
            public void run() {
                context.standManager.deleteStand("K01");
            }
        }, "rejects deleting stand with sold tickets");
    }

    private void testFindStand() {
        Context context = contextWithStand();
        assertEquals(1, context.standManager.search("khan dai a").size(), "finds stand by name");
    }

    private void testFindTicket() {
        Context context = contextWithStand();
        Ticket ticket = context.ticketManager.sellTicket("K01", "K01-G01", "Nguyen Van An", "0900000001");
        assertEquals(ticket.getCode(), context.ticketManager.search("nguyen").get(0).getCode(), "finds ticket by customer");
    }

    private void testCountAvailableSeats() {
        Context context = contextWithStand();
        context.ticketManager.sellTicket("K01", "K01-G01", "An", "0900000001");
        assertEquals(2, context.statisticsManager.countAvailableSeats(), "counts available seats");
    }

    private void testCalculateRevenue() {
        Context context = contextWithStand();
        context.ticketManager.sellTicket("K01", "K01-G01", "An", "0900000001");
        context.ticketManager.sellTicket("K01", "K01-G02", "Binh", "0900000002");
        assertEquals(300000L, context.statisticsManager.totalRevenue(), "calculates active-ticket revenue");
    }

    private Context contextWithStand() {
        Context context = new Context();
        context.standManager.addStand("K01", "Khan dai A", 3, 150000);
        return context;
    }

    private void assertEquals(Object expected, Object actual, String testName) {
        if (expected == null ? actual == null : expected.equals(actual)) {
            passed++;
            return;
        }
        failed++;
        System.out.println("FAILED: " + testName + " (expected " + expected + ", got " + actual + ")");
    }

    private void assertThrows(Runnable action, String testName) {
        try {
            action.run();
            failed++;
            System.out.println("FAILED: " + testName + " (no exception)");
        } catch (IllegalArgumentException expected) {
            passed++;
        }
    }

    private static class Context {
        private final StandManager standManager = new StandManager();
        private final TicketManager ticketManager = new TicketManager(standManager.getStadium());
        private final StatisticsManager statisticsManager = new StatisticsManager(standManager.getStadium(), ticketManager);

        private Context() {
            standManager.setTicketManager(ticketManager);
        }
    }
}
