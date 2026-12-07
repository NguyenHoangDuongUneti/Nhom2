package com.phoneshop.service;

final class Util {
    private Util() {}

    /** Cắt khoảng trắng; chuỗi rỗng thành null. */
    static String clean(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    static long nz(Long v) {
        return v == null ? 0L : v;
    }
}
