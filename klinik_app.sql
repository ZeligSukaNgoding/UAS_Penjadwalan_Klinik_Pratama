-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Waktu pembuatan: 05 Jun 2026 pada 11.59
-- Versi server: 10.4.32-MariaDB
-- Versi PHP: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `klinik_app`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `consultation_schedules`
--

CREATE TABLE `consultation_schedules` (
  `id` int(11) NOT NULL,
  `patient_id` int(11) NOT NULL,
  `doctor_id` int(11) NOT NULL,
  `consultation_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `queue_number` int(11) NOT NULL,
  `status` enum('scheduled','waiting','done','absent','cancelled') DEFAULT 'scheduled',
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `consultation_schedules`
--

INSERT INTO `consultation_schedules` (`id`, `patient_id`, `doctor_id`, `consultation_date`, `start_time`, `end_time`, `queue_number`, `status`, `notes`, `created_at`) VALUES
(1, 1, 2, '2026-05-01', '13:00:00', '14:30:00', 1, 'done', 'Pasien menderita penyakit tulang yang membuat syarafnya menjadi gila', '2026-05-03 15:03:30'),
(2, 1, 2, '2026-04-30', '15:05:00', '13:05:00', 1, 'done', 'Pasien ngantuk', '2026-05-03 15:06:04'),
(3, 2, 1, '2026-05-06', '14:13:00', '16:13:00', 1, 'done', 'Keluhan Flu', '2026-05-03 16:13:57'),
(4, 4, 3, '2026-05-06', '07:42:00', '08:42:00', 2, 'done', 'Keluhan sakit gigi', '2026-05-06 00:42:51'),
(5, 4, 1, '2026-05-12', '20:31:00', '21:31:00', 1, 'done', 'ini kena penyakit batuk', '2026-05-12 13:33:38'),
(6, 1, 2, '2026-05-12', '22:45:00', '23:45:00', 1, 'done', 'Penyakit stecu', '2026-05-12 15:46:08'),
(7, 5, 4, '2026-05-13', '09:03:00', '10:03:00', 2, 'done', 'keluhan kesehatan', '2026-05-13 01:03:52'),
(8, 6, 4, '2026-05-13', '13:58:00', '01:58:00', 1, 'done', 'Sulit Eek', '2026-05-13 01:59:13'),
(9, 1, 2, '2026-05-13', '22:24:00', '11:24:00', 3, 'done', 'Demam', '2026-05-13 03:24:51'),
(10, 7, 2, '2026-05-13', '11:47:00', '00:48:00', 4, 'done', 'Penyakit Banjir', '2026-05-13 04:48:12'),
(11, 7, 4, '2026-05-18', '07:44:00', '08:44:00', 1, 'done', 'Keluhan cepet sembuh', '2026-05-20 00:44:41'),
(12, 6, 2, '2026-05-20', '10:58:00', '11:58:00', 1, 'done', 'Keluhan karang gigi', '2026-05-20 00:58:39');

-- --------------------------------------------------------

--
-- Struktur dari tabel `doctors`
--

CREATE TABLE `doctors` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `specialization` varchar(100) DEFAULT NULL,
  `room` varchar(50) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `doctors`
--

INSERT INTO `doctors` (`id`, `user_id`, `specialization`, `room`, `is_active`, `created_at`) VALUES
(1, 2, 'Dokter Spesialis', '2', 1, '2026-05-03 14:53:27'),
(2, 3, 'Dokter Gigi', '4', 1, '2026-05-03 15:01:16'),
(3, 7, 'Dokter Umum', '5', 1, '2026-05-06 00:40:33'),
(4, 9, 'Dokter Umum', '1', 1, '2026-05-13 01:01:37');

-- --------------------------------------------------------

--
-- Struktur dari tabel `medicines`
--

CREATE TABLE `medicines` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `default_dosage` varchar(100) DEFAULT NULL,
  `default_usage_rule` varchar(255) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `medicines`
--

INSERT INTO `medicines` (`id`, `name`, `default_dosage`, `default_usage_rule`, `notes`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Paracetamol', '500 mg', '3x sehari sehabis makan', 'ini obatnya menimbulkan efek kantuk', 1, '2026-05-13 04:45:19', '2026-05-13 04:45:19'),
(2, 'Ibuprofen', '400 mg', '3x sehari setelah makan', 'Hindari pada riwayat tukak lambung, alergi NSAID, gangguan ginjal, atau hamil kecuali atas instruksi dokter.', 1, '2026-05-15 03:02:44', '2026-05-15 03:02:44'),
(3, 'Cetirizine', '10 mg', '1x sehari, sebaiknya malam', 'Untuk gejala alergi, dosis perlu disesuaikan pada gangguan ginjal.', 1, '2026-05-15 03:03:22', '2026-05-15 03:03:22'),
(4, 'Loratadine', '10 mg', '1x sehari', 'Untuk gejala alergi dosis dapat berbeda pada gangguan hati.', 1, '2026-05-15 03:04:03', '2026-05-15 03:04:03'),
(5, 'Omeprazole', '20 mg', '1x sehari sebelum makan pagi', 'Untuk keluhan asam lambung/GERD, durasi sesuai evaluasi dokter', 1, '2026-05-15 03:04:37', '2026-05-15 03:04:37'),
(6, 'Loperamide', '2 mg', 'Awal 4 mg, lalu 2 mg setiap BAB cair', 'Hentikan saat membaik, hindari bila diare berdarah/demam tinggi kecuali atas instruksi dokter.', 1, '2026-05-15 03:05:23', '2026-05-15 03:05:23'),
(7, 'Oralit / ORS', '1 sachet', 'Larutkan sesuai petunjuk kemasan, minum sedikit-sedikit dan sering', 'Untuk mencegah/mengatasi dehidrasi akibat diare, ORS direkomendasikan WHO/UNICEF untuk rehidrasi oral.', 1, '2026-05-15 03:05:58', '2026-05-15 03:05:58'),
(8, 'Zinc', '20 mg', '1x sehari selama 10–14 hari', 'Umumnya untuk diare anak usia ≥6 bulan, bayi <6 bulan biasanya 10 mg/hari', 1, '2026-05-15 03:06:43', '2026-05-15 03:06:43'),
(9, 'Salbutamol inhaler', '100 mcg/puff', '1–2 puff bila sesak', 'Maksimal umumnya sampai 4 kali dalam 24 jam, evaluasi bila sering butuh inhaler.', 1, '2026-05-15 03:07:22', '2026-05-15 03:07:22'),
(10, 'Metoclopramide', '10 mg', 'Hingga 3x sehari bila mual/muntah', 'Obat resep, penggunaan maksimal umumnya singkat, hingga 5 hari', 1, '2026-05-15 03:07:49', '2026-05-15 03:07:49'),
(11, 'Simethicone', '100-125 mg', '3–4x sehari setelah makan dan sebelum tidur', 'Untuk kembung/berangin, baca aturan sesuai merek/sediaan.', 1, '2026-05-15 03:08:55', '2026-05-15 03:08:55'),
(12, 'Amoxicillin', '550 mg', '3x sehari', 'Antibiotik resep, hanya untuk indikasi infeksi bakteri dan durasi harus sesuai dokter.', 1, '2026-05-15 03:09:34', '2026-05-20 00:38:22'),
(13, 'Paracetamol1', '500mg', '3x setelah makan', 'bebas', 1, '2026-05-20 00:50:19', '2026-05-20 00:50:19');

-- --------------------------------------------------------

--
-- Struktur dari tabel `medicine_recommendations`
--

CREATE TABLE `medicine_recommendations` (
  `id` int(11) NOT NULL,
  `schedule_id` int(11) NOT NULL,
  `patient_id` int(11) NOT NULL,
  `doctor_id` int(11) NOT NULL,
  `medicine_id` int(11) DEFAULT NULL,
  `medicine_name` varchar(100) NOT NULL,
  `dosage` varchar(100) NOT NULL,
  `usage_rule` varchar(255) NOT NULL,
  `duration` varchar(100) DEFAULT NULL,
  `note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `medicine_recommendations`
--

INSERT INTO `medicine_recommendations` (`id`, `schedule_id`, `patient_id`, `doctor_id`, `medicine_id`, `medicine_name`, `dosage`, `usage_rule`, `duration`, `note`, `created_at`, `updated_at`) VALUES
(1, 9, 1, 2, 1, 'Paracetamol', '500 mg', '3x sehari sehabis makan', '5 Hari', 'Jangan telat minum obat, kalau mau sembuh', '2026-05-13 04:46:08', '2026-05-13 04:46:08'),
(2, 10, 7, 2, 1, 'Paracetamol', '500 mg', '3x sehari sehabis makan', '3 Hari', 'Jangan lupa diminum biar tidak banjir', '2026-05-13 04:50:11', '2026-05-13 04:50:11'),
(3, 11, 7, 4, 4, 'Loratadine', '10 mg', '1x sehari', '6 Hari', NULL, '2026-05-20 00:45:33', '2026-05-20 00:45:33'),
(4, 11, 7, 4, 13, 'Paracetamol1', '500mg', '3x setelah makan', '5 hari', 'cepet sembuh', '2026-05-20 00:51:04', '2026-05-20 00:51:04'),
(5, 12, 6, 2, 12, 'Amoxicillin', '550 mg', '3x sehari', '5 Hari', 'cepet sembuh', '2026-05-20 00:59:21', '2026-05-20 00:59:21');

-- --------------------------------------------------------

--
-- Struktur dari tabel `patients`
--

CREATE TABLE `patients` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `medical_record_number` varchar(50) NOT NULL,
  `birth_date` date DEFAULT NULL,
  `gender` enum('male','female') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `patients`
--

INSERT INTO `patients` (`id`, `user_id`, `medical_record_number`, `birth_date`, `gender`, `created_at`) VALUES
(1, 4, 'RM001', '2026-05-01', 'male', '2026-05-03 15:02:39'),
(2, 5, 'RM003', '2026-05-02', 'female', '2026-05-03 16:12:16'),
(4, 8, 'RM007', '2010-08-29', 'female', '2026-05-06 00:42:10'),
(5, 10, 'RM009', '2026-05-01', 'male', '2026-05-13 01:02:14'),
(6, 11, 'RM010', '2026-05-02', 'male', '2026-05-13 01:58:20'),
(7, 12, 'RM011', '2026-05-01', 'male', '2026-05-13 04:47:45');

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','doctor','patient') NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `phone`, `address`, `created_at`) VALUES
(1, 'Admin Klinik', 'admin@klinik.com', '$2a$10$uCsb3FnkL3ZVvEJ3aGnHAeiqZRtbL2H/10Yu7YVHFpEl4OjCyhrCq', 'admin', '08123456789', 'Klinik Utama', '2026-05-03 14:40:08'),
(2, 'Vanessaa', 'maevanessa@gmail.com', '$2a$10$IAij9Er.DO2raIwnBREUUO.fht2NULhpBX1ukeuQnGJFgw1QFVgKK', 'doctor', '081111111111', 'Colomadu', '2026-05-03 14:53:27'),
(3, 'Rafael', 'rafael@gmail.com', '$2a$10$I7UH8Oe16RnTSAG1IZXNGO69dKrgwS6itRjZ5EHTd2ZsZ4xi5SAkG', 'doctor', '082222222222', 'Solo', '2026-05-03 15:01:16'),
(4, 'Riski', 'riskicihuy@gmail.com', '$2a$10$evVwId8wdWFKO7la1U24KuQ4Fnqs9pB7/2h.1qiGzqbxZI570lvrK', 'patient', '083333333333', 'Nganjuk', '2026-05-03 15:02:39'),
(5, 'Elsa', 'elsa@gmail.com', '$2a$10$qF083.TvFWU7ZZgCIbz80eGI.RWINJausm60izK8HYC/N9.Ate1rC', 'patient', '084444444444', 'Colomadu', '2026-05-03 16:12:16'),
(7, 'Zevan', 'zevan@gmail.com', '$2a$10$FEuui989z9spplgW/i2cPOW2yxbCa1PydUqtenrvrE4WNiF6RVG7a', 'doctor', '087777777777', 'Kleco', '2026-05-06 00:40:33'),
(8, 'Elsa', 'elsa123@gmail.com', '$2a$10$5jGyyhpUnLHfOg7XMp.Xg./I.hZcEaWD05tDSsdMYwtjXCIeTnMo2', 'patient', '08888888888', 'Colomadu', '2026-05-06 00:42:10'),
(9, 'Tirta', 'tirta@gmail.com', '$2a$10$m7hfc2SkplI39D7FCBfdU.kVnVD6xWl3C21NtL48F/s3qLPb3frBq', 'doctor', '08999999999', 'Solo', '2026-05-13 01:01:37'),
(10, 'Gia', 'gia@gmail.com', '$2a$10$CBc8.z1LCza5mJTdQ1NH8.JvNz/kdGqWhG7xX300IN79qDNKqCBVm', 'patient', '087777777777', 'Brebes', '2026-05-13 01:02:14'),
(11, 'Gio', 'gio@gmail.com', '$2a$10$GnwcJYZzxzOjDWvkAtThCOB6zxM5M4x17r6OvgFaxRWy.6H8y8HeC', 'patient', '085555555555', 'Nusukan', '2026-05-13 01:58:20'),
(12, 'Yanuar', 'yanuar@gmail.com', '$2a$10$FD46GaTf2EMKKttjAbPU/.N/.U1hNqJ86T35QqRyOQSjWWqE4HM.i', 'patient', '085555555555', 'Joyontakan Banjir', '2026-05-13 04:47:45');

--
-- Indexes for dumped tables
--

--
-- Indeks untuk tabel `consultation_schedules`
--
ALTER TABLE `consultation_schedules`
  ADD PRIMARY KEY (`id`),
  ADD KEY `patient_id` (`patient_id`),
  ADD KEY `doctor_id` (`doctor_id`);

--
-- Indeks untuk tabel `doctors`
--
ALTER TABLE `doctors`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indeks untuk tabel `medicines`
--
ALTER TABLE `medicines`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uk_medicines_name` (`name`);

--
-- Indeks untuk tabel `medicine_recommendations`
--
ALTER TABLE `medicine_recommendations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_med_rec_schedule` (`schedule_id`),
  ADD KEY `fk_med_rec_patient` (`patient_id`),
  ADD KEY `fk_med_rec_doctor` (`doctor_id`),
  ADD KEY `fk_med_rec_medicine` (`medicine_id`);

--
-- Indeks untuk tabel `patients`
--
ALTER TABLE `patients`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `medical_record_number` (`medical_record_number`),
  ADD UNIQUE KEY `uk_patients_medical_record_number` (`medical_record_number`),
  ADD KEY `user_id` (`user_id`);

--
-- Indeks untuk tabel `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT untuk tabel yang dibuang
--

--
-- AUTO_INCREMENT untuk tabel `consultation_schedules`
--
ALTER TABLE `consultation_schedules`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT untuk tabel `doctors`
--
ALTER TABLE `doctors`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT untuk tabel `medicines`
--
ALTER TABLE `medicines`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT untuk tabel `medicine_recommendations`
--
ALTER TABLE `medicine_recommendations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT untuk tabel `patients`
--
ALTER TABLE `patients`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT untuk tabel `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `consultation_schedules`
--
ALTER TABLE `consultation_schedules`
  ADD CONSTRAINT `consultation_schedules_ibfk_1` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `consultation_schedules_ibfk_2` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `doctors`
--
ALTER TABLE `doctors`
  ADD CONSTRAINT `doctors_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `medicine_recommendations`
--
ALTER TABLE `medicine_recommendations`
  ADD CONSTRAINT `fk_med_rec_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_med_rec_medicine` FOREIGN KEY (`medicine_id`) REFERENCES `medicines` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_med_rec_patient` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_med_rec_schedule` FOREIGN KEY (`schedule_id`) REFERENCES `consultation_schedules` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `patients`
--
ALTER TABLE `patients`
  ADD CONSTRAINT `patients_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
