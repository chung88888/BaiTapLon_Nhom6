package model;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;

public class Stadium {
    private final ArrayList<Stand> stands = new ArrayList<Stand>();
    private final HashSet<String> standCodes = new HashSet<String>();
    private final HashMap<String, Stand> standByCode = new HashMap<String, Stand>();

    public void addStand(Stand stand) {
        String code = stand.getCode();
        if (standCodes.contains(code)) {
            throw new IllegalArgumentException("Ma khan dai da ton tai.");
        }
        standCodes.add(code);
        stands.add(stand);
        standByCode.put(code, stand);
    }

    public Stand findStand(String code) {
        if (code == null) {
            return null;
        }
        return standByCode.get(code.trim().toUpperCase());
    }

    public void removeStand(String code) {
        Stand stand = findStand(code);
        if (stand == null) {
            throw new IllegalArgumentException("Khong tim thay khan dai.");
        }
        stands.remove(stand);
        standCodes.remove(stand.getCode());
        standByCode.remove(stand.getCode());
    }

    public ArrayList<Stand> getStands() {
        return new ArrayList<Stand>(stands);
    }
}
