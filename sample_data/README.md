# Sample Datasets (Synthetic Data Only)

> **Important Disclaimer:** Every file in this folder contains **100% synthetic/fictional data** created solely for development, testing, and internship demonstration of ChronoGraph. None of these users, devices, IP addresses, files, or incidents belong to any real organization.

## Files

| File | Description |
| :--- | :--- |
| `sample_events.json` | 12 chronological synthetic events depicting a fictional suspicious-access scenario (off-hours VPN login → privilege check → sensitive archive access → bulk export → cleanup attempt). |

## Standard Event Schema

Both CSV and JSON ingestion pipelines (planned for Day 9) align to these fields:

| Field | Required | Description |
| :--- | :---: | :--- |
| `event_id` | Yes | Unique identifier (e.g., `EVT-1001`) |
| `timestamp` | Yes | ISO-8601 UTC timestamp (e.g., `2026-11-14T22:14:05Z`) |
| `event_type` | Yes | Category (`auth`, `process`, `file_access`, `network`, `database`, `alert`) |
| `actor` | Yes | User or service account performing the action |
| `action` | Yes | Specific verb/action performed (`login_success`, `file_read`, `export_archive`, etc.) |
| `target` | Yes | Affected resource (file path, database table, app, or endpoint) |
| `device` | No | Hostname or device ID |
| `ip_address` | No | Source IP address (RFC 5737 documentation/private ranges only) |
| `application` | No | Application or service name |
| `severity` | No | `low`, `medium`, `high`, or `critical` |
| `is_synthetic` | Yes | Always `true` for sample datasets |
| `metadata` | No | Additional structured key-value forensic context |
