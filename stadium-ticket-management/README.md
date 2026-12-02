# Stadium Ticket Management

Java Console mini project for stadium stand and ticket management. It uses only standard Java collections and no database, GUI, framework, Stream API, or external library.

## Visual Studio Code

Open this folder in Visual Studio Code, install the `Extension Pack for Java` if it is not already installed, then open `src/main/java/Main.java` and click **Run** above `main`. The included `.vscode` configuration lets VS Code use the JDK installed on the current computer and also provides `Run Stadium Ticket Management` and `Run Tests` in the Run and Debug panel.

## Run

Compile the application:

```sh
javac -d out $(find src/main/java -name '*.java')
```

Run it:

```sh
java -cp out Main
```

Compile and run the included checks:

```sh
javac -d out $(find src/main/java src/test/java -name '*.java')
java -cp out TestRunner
```

## Collections used

- `String[]`: fixed console menu entries.
- `ArrayList`: lists of stands, seats, and tickets.
- `HashSet`: unique stand and seat codes.
- `HashMap`: stand code to stand mapping and revenue by stand.
- `Hashtable`: ticket code to ticket lookup.
