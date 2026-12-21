import { useState } from 'react';
import { useApp } from '../app/store';
import Btn from '../components/Btn';
import Icon from '../components/Icon';

/**
 * Onboarding, three deliberately different screens rather than one template:
 *   1. full-bleed photo, copy over the image  — what the product feels like
 *   2. a mock of the verdict card             — what the product decides
 *   3. the four Swiggy servers                — what the product is wired to
 * Same tokens and typography throughout; different composition on purpose.
 */
export default function CarouselScreen() {
  const { go } = useApp();
  const [index, setIndex] = useState(0);
  const last = index === 2;

  const next = () => (last ? go('communities') : setIndex(index + 1));

  return (
    <div className="scene scene--modal">
      <div className="statusbar">
        <span>9:41</span>
        <span className="statusbar__right">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>

      <div className="onb">
        <div className="onb__top">
          <div className="onb__dots" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`onb__dot ${i === index ? 'is-on' : ''}`.trim()} />
            ))}
          </div>
          <button type="button" className="link onb__skip" onClick={() => go('communities')}>
            Skip
          </button>
        </div>

        {index === 0 ? (
          <section className="onb1" key="s1">
            <div className="onb1__frame">
              <img src="/img/onboarding-veg.jpg" alt="" aria-hidden="true" className="onb1__img" />
              <div className="onb1__scrim" />
              <div className="onb1__copy">
                <h1 className="onb1__title">
                  Cook tonight
                  <br />
                  with what&apos;s
                  <br />
                  already home.
                </h1>
                <p className="onb1__sub">
                  Scan a shelf or sync past Swiggy orders once — we keep track of what you have.
                </p>
              </div>
            </div>
            <p className="onb__note">No typing. No “what do I even have?” spiral.</p>
          </section>
        ) : null}

        {index === 1 ? (
          <section className="onb2" key="s2">
            <h1 className="onb2__title">One call at 6 pm. Not another feed.</h1>

            <div className="onb2__card">
              <div className="onb2__card-head">
                <span className="onb2__badge">
                  Recommended
                </span>
                <span className="onb2__conf">5 of 7 ready</span>
              </div>
              <p className="onb2__headline">Beetroot tikkis fit your 35-minute window</p>
              <p className="onb2__why">You have potato and rava. One ₹20 buy and it&apos;s dinner.</p>
              <div className="onb2__stats">
                <div>
                  <b>₹145</b>
                  <span>tonight</span>
                </div>
                <div>
                  <b>30m</b>
                  <span>to plate</span>
                </div>
                <div>
                  <b className="onb2__save">₹95</b>
                  <span>kept</span>
                </div>
              </div>
            </div>

            <ul className="onb2__pills">
              <li>Cook it</li>
              <li>Or order it instead</li>
              <li>Either way, tonight is decided</li>
            </ul>
          </section>
        ) : null}

        {index === 2 ? (
          <section className="onb3" key="s3">
            <p className="onb__eyebrow">Connected to Swiggy</p>
            <h1 className="onb3__title">
              Cook the gap,
              <br />
              or order it
              <br />
              instead.
            </h1>

            <div className="onb3__grid">
              {[
                { name: 'Instamart', tools: 16, role: 'missing items' },
                { name: 'Food', tools: 20, role: 'ready meals' },
                { name: 'Dineout', tools: 11, role: 'table bookings' },
                { name: 'Scenes', tools: 15, role: 'campus events' },
              ].map((s) => (
                <div className="onb3__server" key={s.name}>
                  <span className="onb3__name">{s.name}</span>
                  <span className="onb3__role">{s.role}</span>
                </div>
              ))}
            </div>

            <p className="onb3__foot">
              Live prices and real availability from your Swiggy account.
            </p>
          </section>
        ) : null}

        <div className="onb__actions">
          <div className="onb__nav">
            <button
              type="button"
              className="carousel__arrow"
              onClick={() => setIndex(Math.max(0, index - 1))}
              disabled={index === 0}
              aria-label="Previous"
            >
              <Icon name="chevron-left" size={18} />
            </button>
            <span className="micro onb__count">
              {index + 1} / 3
            </span>
            <button
              type="button"
              className="carousel__arrow"
              onClick={() => setIndex(Math.min(2, index + 1))}
              disabled={last}
              aria-label="Next"
            >
              <Icon name="chevron-right" size={18} />
            </button>
          </div>
          <Btn block onClick={next}>
            {last ? 'Choose my communities' : 'Next'}
          </Btn>
        </div>
      </div>

      <div className="homebar" />
    </div>
  );
}
