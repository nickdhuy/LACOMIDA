# LACOMIDA – Run on another PC and use on your phone

Use this guide after you’ve copied the whole **LACOMIDA** project folder to the other PC.

---

## 1. Install Node.js on the other PC

1. Go to [https://nodejs.org](https://nodejs.org).
2. Download the **LTS** version and install it (default options are fine).
3. Restart any open terminals or the PC if needed.

---

## 2. Install project dependencies

1. Open **Command Prompt** or **PowerShell** on the other PC.
2. Go into the project folder (use your actual path if different):

   ```bash
   cd C:\Users\YourName\Documents\LACOMIDA
   ```

3. Install the data-layer workspace:

   ```bash
   npm install
   ```

4. Go into the webapp folder and install its dependencies:

   ```bash
   cd webapp
   npm install
   ```

---

## 3. Allow the dev server through the firewall (one-time)

So your phone can reach the server on port 5173:

1. Press the **Windows** key, type **PowerShell**.
2. Right-click **Windows PowerShell** → **Run as administrator**.
3. Go to the webapp folder:

   ```powershell
   cd "C:\Users\YourName\Documents\LACOMIDA\webapp"
   ```
   (Change the path to where your LACOMIDA folder is.)

4. If you get a script execution error, run:

   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process
   ```

5. Run the firewall script:

   ```powershell
   .\allow-port-5173.ps1
   ```

6. Close the Administrator window when it says “Done.”

---

## 4. Start the server

1. Open a **normal** Command Prompt or PowerShell (no need for Admin).
2. Go to the webapp folder:

   ```bash
   cd C:\Users\YourName\Documents\LACOMIDA\webapp
   ```

3. Start the dev server:

   ```bash
   npm run dev
   ```

4. Wait until you see something like:

   ```
   Local:   http://localhost:5173/
   Network: http://192.168.x.x:5173/
   ```

5. Note the **Network** address (e.g. `http://192.168.1.10:5173`). You’ll use this on your phone.

Keep this window open while you use the app on your phone.

---

## 5. Connect your phone to the same Wi‑Fi

- On your **iPhone**, connect to the **same Wi‑Fi network** as the other PC.
- Guest or “IoT” networks often can’t see the PC; use the main Wi‑Fi if in doubt.

---

## 6. Open the app on your phone

1. On your **iPhone**, open **Safari**.
2. In the address bar, type the **Network** URL from step 4 (e.g. `http://192.168.1.10:5173`).
3. Tap **Go**.
4. The LACOMIDA app should load. If it doesn’t, check:
   - Same Wi‑Fi as the PC.
   - Correct IP and `:5173` in the URL.
   - The server is still running on the PC (step 4 window still open).

---

## 7. Add the app to your home screen

1. In **Safari**, with the app open, tap the **Share** button (square with an arrow at the bottom).
2. Scroll down and tap **Add to Home Screen**.
3. Edit the name if you like (e.g. “LACOMIDA”), then tap **Add**.
4. A LACOMIDA icon will appear on your home screen.

Whenever you open that icon, the app will load. The PC must be on, the server must be running (`npm run dev`), and the phone must be on the same Wi‑Fi.

---

## Quick checklist

| Step | What to do |
|------|------------|
| 1 | Install Node.js (LTS) on the other PC |
| 2 | In project folder: `npm install`, then `cd webapp` and `npm install` |
| 3 | Run **PowerShell as Administrator** → go to `webapp` → run `.\allow-port-5173.ps1` |
| 4 | In a normal terminal: `cd webapp` → `npm run dev` → note the **Network** URL |
| 5 | Phone on same Wi‑Fi as the PC |
| 6 | In Safari on phone: open the Network URL (e.g. `http://192.168.1.10:5173`) |
| 7 | Safari → Share → Add to Home Screen → Add |

---

## If the phone still can’t load the app

- Run step 3 again (firewall script as Administrator).
- On the PC, in the folder where you ran `npm run dev`, confirm you see the **Network** line and use that exact URL.
- Make sure no other app is using port 5173, then run `npm run dev` again.
