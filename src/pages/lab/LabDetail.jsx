import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import axiosInstance from "../../axios";
import { API_URL } from "../../utils/constants";
import { safeLocalStorage } from "../../utils/safeStorage";
import { sanitizeHTML } from "../../utils/sanitize";
import { formatDayLine } from "../../utils/eventDateLabels";
import { buildEventJsonLd } from "../../utils/eventJsonLd";
import useCartStore from "../../stores/useCartStore";
import useProfileStore from "../../stores/useProfileStore";
import PageLayout from "../../components/layout/PageLayout/PageLayout";
import PageMeta from "../../components/seo/PageMeta";
import DotsRow from "../../components/ui/DotsRow";
import MemberPrice, { discountedPrice } from "../../components/ui/MemberPrice";
import { formatPrice, formatDateToHour } from "../../utils/utils";
import CardViewButton from "../../components/cardView/CardViewButton";
import CartToast from "../../components/toast/CartToast";
import "./LabDetail.css";

function LabDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [t, i18next] = useTranslation("translation");
  const lang = i18next.language === "es" ? "es" : "ca";
  const { addToCart } = useCartStore();
  const { user_profile = "" } = useProfileStore();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  // Whether the event was fetched with a session: its `discount` is personal.
  const fetchedAuthenticated = useRef(false);

  const fetchEvent = () => {
    fetchedAuthenticated.current = !!safeLocalStorage.getItem("access");
    return axiosInstance
      .get(`${API_URL}events/${id}/`)
      .then((res) => setEvent(res.data));
  };

  useEffect(() => {
    setLoading(true);
    setEvent(null);
    fetchEvent()
      .catch((err) => console.warn("ERROR: ", err))
      .finally(() => setLoading(false));
  }, [id]);

  // Session changed after the event loaded (login, failed token refresh):
  // reload it in place so a member sees their discount without a reload.
  useEffect(() => {
    if (!user_profile) return;
    const isAuthenticated = user_profile !== "GUEST";
    if (isAuthenticated !== fetchedAuthenticated.current) {
      fetchEvent().catch((err) => console.warn("ERROR: ", err));
    }
  }, [user_profile]);

  const jsonLd = useMemo(() => buildEventJsonLd(event, id, "lab"), [event, id]);

  const eventName = event?.header || event?.name || "";
  const eventTitle = event?.name || event?.header || "";
  const isLogged = user_profile === "LOGGED" || user_profile === "MEMBER";
  const isMember = user_profile === "MEMBER";
  // The API only returns a discount for users it applies to; the isLogged
  // guard just avoids showing a stale one right after a logout.
  const discount = isLogged ? Number(event?.discount) || 0 : 0;
  // Public, user-independent discount members get (API `member_discount`).
  // Shown to guests and non-member users as an incentive to join, only
  // when they don't already get a discount of their own.
  const memberDiscount = Number(event?.member_discount) || 0;
  const hasPrice = parseFloat(event?.price) > 0 && !event?.cancelled;
  const showMemberTeaser =
    hasPrice && !isMember && discount === 0 && memberDiscount > 0;
  const memberPrice = showMemberTeaser
    ? formatPrice(discountedPrice(event.price, memberDiscount))
    : null;
  const hero = event?.images?.[0];
  const portrait = event?.images?.[1];
  const description = event?.description ? sanitizeHTML(event.description) : "";

  const entrada = event?.cancelled
    ? t("lab.cancellat")
    : event?.price === 0 || event?.price === "0" || event?.price === "0.00"
      ? t("lab.gratuita")
      : event?.price
        ? <MemberPrice price={event.price} discount={discount} />
        : null;

  const handleAddToCart = () => {
    const variants = event?.variants || [];
    if (variants.length === 0) return;
    addToCart(variants[0].id).then(() => {
      toast(<CartToast />, {
        position: "bottom-center",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: false,
        draggable: true,
        progress: undefined,
        className: "toast-black-background",
      });
      navigate(user_profile === "LOGGED" ? "/pagament" : "/inicia-sessio");
    }).catch(() => {}); // el store ya ha mostrado el toast de error
  };

  if (!loading && !eventName) {
    return (
      <PageLayout section="lab" promo>
        <PageMeta title={t("menu.lab")} url={`/lab/${id}`} />
        <div className="lab-detail__not-found">
          <p>{t("errors.linkBuit1")}</p>
          <p>{t("errors.linkBuit2")}</p>
          <Link to="/lab" className="lab-detail__back-link">
            {t("lab.torna")}
          </Link>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout section="lab" promo loading={loading}>
      {!loading && eventName && (
        <PageMeta
          title={eventName}
          description={description ? description.replace(/<[^>]+>/g, "").slice(0, 200) : undefined}
          image={hero || undefined}
          url={`/lab/${id}`}
          type="event"
          jsonLd={jsonLd}
        />
      )}
      {!loading && eventName && (
        <div className="lab-detail">
          <nav aria-label={t("lab.breadcrumb")} className="lab-detail__breadcrumb">
            <Link to="/">AMEBA</Link>
            <span>|</span>
            <Link to="/lab">{t("menu.lab")}</Link>
            {event.type && (
              <>
                <span>|</span>
                <Link to={`/lab?tipus=${encodeURIComponent(event.type)}`}>{event.type}</Link>
              </>
            )}
            <span>|</span>
            <span>{eventName}</span>
          </nav>

          <section className="lab-detail__hero">
            <div className="lab-detail__hero-left">
              <DotsRow count={7} className="lab-detail__dots" />
              <h1 className="lab-detail__title">{eventTitle}</h1>

              <dl className="lab-detail__info">
                {event.address && (
                  <div>
                    <dt>{t("lab.localitzacio")}:</dt>
                    <dd>{event.address}</dd>
                  </div>
                )}
                {event.datetime && (
                  <div>
                    <dt>{t("lab.dia")}:</dt>
                    <dd>{formatDayLine(event.datetime, lang)}</dd>
                  </div>
                )}
                {event.datetime && (
                  <div>
                    <dt>{t("lab.horari")}:</dt>
                    <dd>{formatDateToHour(event.datetime).replace(":", ".")}h</dd>
                  </div>
                )}
                {event.tallerista && (
                  <div>
                    <dt>{t("lab.tallerista")}:</dt>
                    <dd>{event.tallerista}</dd>
                  </div>
                )}
                {entrada && (
                  <div>
                    <dt>{t("lab.entrada")}:</dt>
                    <dd>{entrada}</dd>
                  </div>
                )}
                {showMemberTeaser && (
                  <div>
                    <dt>{t("lab.preu-socis")}:</dt>
                    <dd>
                      {memberPrice}{" "}
                      <span className="member-price__tag">-{memberDiscount}%</span>
                    </dd>
                  </div>
                )}
              </dl>

              <div className="lab-detail__cta lab-detail__cta--hero">
                <CardViewButton
                  type="ACTIVITAT"
                  price={event.price}
                  stock={event.stock}
                  cancelled={event.cancelled}
                  datetime={event.datetime}
                  maps_url={event.maps_url}
                  onAddToCart={handleAddToCart}
                />
              </div>
            </div>

            <div className="lab-detail__hero-right">
              {hero ? (
                <img src={hero} alt={eventName} className="lab-detail__hero-image" />
              ) : (
                <div className="lab-detail__hero-placeholder" aria-hidden="true" />
              )}
            </div>
          </section>

          {discount > 0 && !event.cancelled ? (
            <section className="lab-detail__promo">
              <p>{t("lab.promo-text-soci", { discount })}</p>
            </section>
          ) : (
            !isMember && (
              <section className="lab-detail__promo">
                <p>
                  {showMemberTeaser
                    ? t("lab.promo-text-descompte", {
                        price: memberPrice,
                        discount: memberDiscount,
                      })
                    : t("lab.promo-text")}
                  {showMemberTeaser && !isLogged && (
                    <>
                      {" "}
                      <Link to="/inicia-sessio" className="lab-detail__login-link">
                        {t("lab.ja-ets-soci")}
                      </Link>
                    </>
                  )}
                </p>
                <Link to="/associacio/nou-soci" className="lab-detail__badge">
                  {t("footer.hazte-socio")}
                </Link>
              </section>
            )
          )}

          <section
            className={`lab-detail__body${portrait ? "" : " lab-detail__body--no-portrait"}`}
          >
            <div className="lab-detail__intro">
              {description && (
                <div dangerouslySetInnerHTML={{ __html: description }} />
              )}
              <div className="lab-detail__cta">
                <CardViewButton
                  type="ACTIVITAT"
                  price={event.price}
                  stock={event.stock}
                  cancelled={event.cancelled}
                  datetime={event.datetime}
                  maps_url={event.maps_url}
                  onAddToCart={handleAddToCart}
                />
              </div>
            </div>

            {portrait && (
              <div className="lab-detail__portrait">
                <img src={portrait} alt="" className="lab-detail__portrait-image" />
                {event.tallerista && (
                  <span className="lab-detail__portrait-caption">
                    {event.tallerista} · {t("lab.retrat")}
                  </span>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </PageLayout>
  );
}

export default LabDetail;
