package com.phoneshop.common;

import java.util.Set;

/** Các hằng số trạng thái / vai trò, khớp với ràng buộc CHECK trong CSDL. */
public final class Status {
    private Status() {}

    // Vai trò
    public static final String ADMIN = "Admin";
    public static final String STAFF = "Staff";
    public static final String CUSTOMER = "Customer";

    // Hóa đơn
    public static final String CHO_DUYET = "Chờ duyệt";
    public static final String DANG_GIAO = "Đang giao";
    public static final String DA_GIAO = "Đã giao";
    public static final String DA_HUY = "Đã hủy";
    public static final Set<String> HOA_DON_ALL = Set.of(CHO_DUYET, DANG_GIAO, DA_GIAO, DA_HUY);

    // Loại hóa đơn
    public static final String ONLINE = "Online";
    public static final String TAI_QUAY = "TaiQuay";

    // Phiếu nhập
    public static final String PN_CHO = "Chờ xác nhận";
    public static final String PN_XAC_NHAN = "Đã xác nhận";
    public static final String PN_HUY = "Đã hủy";
}
