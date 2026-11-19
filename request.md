# REQUEST

## Fabric Construction

### [06-11-2026]

1. Kalau 1 jenis kain, jumlah section langsung max disesuaikan dengan panjang per cones
2. Kalau > 1 jenis kain, jumlah section otomatis berubah tanpa harus merubah dulu section/panjang/jumlah roll dikain pertama

> 1. _Done_
> 2. _Done_

### [09-11-2026]

1. Kalau > 1 jenis kain, ketika jumlah section dikedua kain sudah dirubah, kemudian panjang test dirubah disalah satu kain, jumlah section jangan sampai berubah lagi (selama perubahan panjang test tetap cukup dengan panjang per cones) karena menghitung ulang

# Perhitungan

## Pembagian Section

$$
\LARGE
N_{\text{section}} = \left\lfloor \frac{L_{\text{cone}}}{\sum_{i=1}^{n} \ell_i} \right\rfloor
$$

| Simbol               | Keterangan                                 |
| -------------------- | ------------------------------------------ |
| $n$                  | Banyaknya kain                             |
| $i$                  | Indeks kain, $i = 1, 2, \dots, m$          |
| $\ell_i$             | Panjang per section/beam untuk kain ke-$i$ |
| $L_{\text{cone}}$    | Total panjang benang per cones             |
| $N_{\text{section}}$ | Jumlah section                             |
