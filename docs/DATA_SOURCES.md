# Rujukan Basis Data Kimia & Validasi Ilmiah (Data Sources)
## Data Kimia Senyawa Hidrokarbon HydrocarbonEdu

Seluruh data kimia yang dimuat dalam `src/data/hydrocarbonData.js` diverifikasi menggunakan basis data kimia resmi dan terpercaya.

---

### 1. Senyawa Molekul 3D (`MOLECULES_3D`)

| Nama Molekul | Rumus Kimia | Golongan | Bentuk Geometri | Hibridisasi Karbon | Sudut Ikatan | CID PubChem | Sumber Rujukan Resmi |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Metana** | $CH_4$ | Alkana | Tetrahedral | $sp^3$ | $109,5^\circ$ | **297** | PubChem CID 297; IUPAC Gold Book |
| **Etana** | $C_2H_6$ | Alkana | Tetrahedral di tiap C | $sp^3$ | $109,5^\circ$ | **6324** | PubChem CID 6324; CRC Handbook |
| **Etena (Etilena)** | $C_2H_4$ | Alkena | Trigonal Planar | $sp^2$ | $120^\circ$ | **6325** | PubChem CID 6325; IUPAC Gold Book |
| **Etuna (Asetilena)** | $C_2H_2$ | Alkuna | Linear | $sp$ | $180^\circ$ | **6326** | PubChem CID 6326; CRC Handbook |
| **Propana** | $C_3H_8$ | Alkana | Tetrahedral di tiap C | $sp^3$ | $109,5^\circ$ | **6334** | PubChem CID 6334; CRC Handbook |
| **Isobutana (2-Metilpropana)** | $C_4H_{10}$ | Alkana Bercabang | Tetrahedral | $sp^3$ | $109,5^\circ$ | **6360** | PubChem CID 6360; CRC Handbook |
| **Benzena** | $C_6H_6$ | Aromatik | Planar Segienam Heksagonal | $sp^2$ | $120^\circ$ | **241** | PubChem CID 241; IUPAC Gold Book |

---

### 2. Titik Didih Deret Homolog Alkana ($C_nH_{2n+2}$)

| Senyawa | Rumus Molekul | Jumlah C | Titik Didih ($^\circ\text{C}$) | Wujud pada Suhu Kamar ($25^\circ\text{C}$) | Sumber Rujukan |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Metana | $CH_4$ | 1 | $-161,5$ | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| Etana | $C_2H_6$ | 2 | $-88,6$ | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| Propana | $C_3H_8$ | 3 | $-42,1$ | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| Butana | $C_4H_{10}$ | 4 | $-0,5$ | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| Pentana | $C_5H_{12}$ | 5 | $36,1$ | Cair | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| Heksana | $C_6H_{14}$ | 6 | $68,7$ | Cair | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| Heptana | $C_7H_{16}$ | 7 | $98,4$ | Cair | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| Oktana | $C_8H_{18}$ | 8 | $125,7$ | Cair | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |

---

### 3. Titik Didih Deret Homolog Alkena ($C_nH_{2n}$)

| Senyawa | Rumus Molekul | Jumlah C | Titik Didih ($^\circ\text{C}$) | Wujud pada Suhu Kamar ($25^\circ\text{C}$) | Sumber Rujukan |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Etena | $C_2H_4$ | 2 | $-103,7$ | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| Propena | $C_3H_6$ | 3 | $-47,6$ | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| 1-Butena | $C_4H_8$ | 4 | $-6,3$ | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| 1-Pentena | $C_5H_{10}$ | 5 | $30,0$ | Cair | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| 1-Heksena | $C_6H_{12}$ | 6 | $63,4$ | Cair | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |

---

### 4. Titik Didih Deret Homolog Alkuna ($C_nH_{2n-2}$)

| Senyawa | Rumus Molekul | Jumlah C | Titik Didih ($^\circ\text{C}$) | Wujud pada Suhu Kamar ($25^\circ\text{C}$) | Sumber Rujukan |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Etuna | $C_2H_2$ | 2 | $-84,0$ (sublimasi) | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| Propuna | $C_3H_4$ | 3 | $-23,2$ | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| 1-Butuna | $C_4H_6$ | 4 | $8,1$ | Gas | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| 1-Pentuna | $C_5H_8$ | 5 | $40,2$ | Cair | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |
| 1-Heksuna | $C_6H_{10}$ | 6 | $71,3$ | Cair | CRC Handbook of Chemistry & Physics; NIST Chemistry WebBook |

---

### 5. Catatan Validasi
- Seluruh koordinat spasial atom ($x, y, z$) pada `MOLECULES_3D` disesuaikan untuk visualisasi sudut valensi ikatan kovalen Three.js.
- CID (Compound Identification) mengacu langsung ke basis data senyawa kimia publik **PubChem (National Center for Biotechnology Information / NIH)** dan kompatibel dengan tautan embed MolView (`https://molview.org/?cid=<CID>`).
- Parameter kimia yang memerlukan eksperimen kondisi khusus di luar STP diberi catatan jelas pada deskripsi materi.
