include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-komari-agent
PKG_VERSION:=2.0.0
PKG_RELEASE:=1

LUCI_TITLE:=LuCI for Komari Agent
LUCI_DEPENDS:=+luci-base +curl +ca-bundle +flock +jsonfilter
LUCI_PKGARCH:=all

define Package/luci-app-komari-agent/conffiles
/etc/config/komari-agent
endef

define Build/Prepare/luci-app-komari-agent
	chmod 0600 $(PKG_BUILD_DIR)/root/etc/config/komari-agent
	$(INSTALL_DIR) $(PKG_BUILD_DIR)/root$(LUCI_LIBRARYDIR)/i18n
	$(STAGING_DIR_HOSTPKG)/bin/po2lmo ./i18n/zh-cn.po \
		$(PKG_BUILD_DIR)/root$(LUCI_LIBRARYDIR)/i18n/komari-agent.zh-cn.lmo
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
