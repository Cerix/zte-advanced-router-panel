export const SIGNAL_FIELDS = `
loginfo wan_active_band wan_active_channel wan_lte_ca wan_ipaddr cell_id network_type
network_provider_fullname rmcc rmnc bandwidth tx_power net_select ppp_status
rscp_1 ecio_1 rscp_2 ecio_2 rscp_3 ecio_3 rscp_4 ecio_4
ngbr_cell_info lte_multi_ca_scell_info lte_multi_ca_scell_sig_info
lte_band lte_rsrp lte_rsrq lte_rssi lte_snr
lte_ca_pcell_band lte_ca_pcell_freq lte_ca_pcell_bandwidth
lte_rsrp_1 lte_rsrp_2 lte_rsrp_3 lte_rsrp_4 lte_snr_1 lte_snr_2 lte_snr_3 lte_snr_4
lte_pci lte_pci_lock lte_earfcn_lock lte_band_lock
5g_rx0_rsrp 5g_rx1_rsrp Z5g_rsrp Z5g_rsrq Z5g_SINR
nr5g_cell_id nr5g_pci nr5g_action_channel nr5g_action_band nr5g_action_nsa_band
nr_ca_pcell_band nr_ca_pcell_freq nr_multi_ca_scell_info
nr5g_sa_band_lock nr5g_nsa_band_lock nr5g_cell_lock nr5g_nsa_bandwidth
pm_sensor_ambient pm_sensor_mdm pm_sensor_5g pm_sensor_pa1 wifi_chip_temp
`.trim().split(/\s+/);

export const TRAFFIC_FIELDS = `
realtime_tx_thrpt realtime_rx_thrpt realtime_tx_bytes realtime_rx_bytes realtime_time
monthly_tx_bytes monthly_rx_bytes monthly_time date_month
`.trim().split(/\s+/);

export const DEVICE_FIELDS = `
modem_main_state pin_status imsi sim_imsi msisdn imei wa_inner_version cr_version hardware_version
web_version mac_address lan_ipaddr ipv6_wan_ipaddr opms_wan_mode pdp_type LocalDomain
gps_lat gps_lon
`.trim().split(/\s+/);
